const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("SocialToken", function () {
  let socialToken;
  let owner;
  let addr1;
  let addr2;
  let minter;

  beforeEach(async function () {
    [owner, addr1, addr2, minter] = await ethers.getSigners();

    const SocialToken = await ethers.getContractFactory("SocialToken");
    socialToken = await SocialToken.deploy();
    await socialToken.deployed();

    // Grant minter role to minter account
    const MINTER_ROLE = await socialToken.MINTER_ROLE();
    await socialToken.grantRole(MINTER_ROLE, minter.address);
  });

  describe("Deployment", function () {
    it("Should set the correct name and symbol", async function () {
      expect(await socialToken.name()).to.equal("BlockSocial Token");
      expect(await socialToken.symbol()).to.equal("SOCIAL");
    });

    it("Should set the correct initial supply", async function () {
      const initialSupply = await socialToken.INITIAL_SUPPLY();
      expect(await socialToken.totalSupply()).to.equal(initialSupply);
    });

    it("Should set the correct max supply", async function () {
      const maxSupply = await socialToken.MAX_SUPPLY();
      expect(maxSupply).to.equal(ethers.utils.parseEther("1000000000"));
    });

    it("Should grant admin role to deployer", async function () {
      const DEFAULT_ADMIN_ROLE = await socialToken.DEFAULT_ADMIN_ROLE();
      expect(await socialToken.hasRole(DEFAULT_ADMIN_ROLE, owner.address)).to.be.true;
    });
  });

  describe("Minting", function () {
    it("Should allow minter to mint tokens", async function () {
      const amount = ethers.utils.parseEther("1000");
      await socialToken.connect(minter).mint(addr1.address, amount, "Test mint");
      
      expect(await socialToken.balanceOf(addr1.address)).to.equal(amount);
    });

    it("Should not allow non-minter to mint tokens", async function () {
      const amount = ethers.utils.parseEther("1000");
      await expect(
        socialToken.connect(addr1).mint(addr2.address, amount, "Test mint")
      ).to.be.revertedWith("AccessControl: account " + addr1.address.toLowerCase() + " is missing role " + await socialToken.MINTER_ROLE());
    });

    it("Should not allow minting beyond max supply", async function () {
      const maxSupply = await socialToken.MAX_SUPPLY();
      const currentSupply = await socialToken.totalSupply();
      const excessAmount = maxSupply.sub(currentSupply).add(1);
      
      await expect(
        socialToken.connect(minter).mint(addr1.address, excessAmount, "Excess mint")
      ).to.be.revertedWith("SocialToken: Max supply exceeded");
    });

    it("Should emit TokensMinted event", async function () {
      const amount = ethers.utils.parseEther("1000");
      await expect(socialToken.connect(minter).mint(addr1.address, amount, "Test mint"))
        .to.emit(socialToken, "TokensMinted")
        .withArgs(addr1.address, amount, "Test mint");
    });
  });

  describe("Burning", function () {
    beforeEach(async function () {
      // Give addr1 some tokens to burn
      const amount = ethers.utils.parseEther("1000");
      await socialToken.connect(minter).mint(addr1.address, amount, "Test mint");
    });

    it("Should allow minter to burn tokens from any address", async function () {
      const amount = ethers.utils.parseEther("100");
      const initialBalance = await socialToken.balanceOf(addr1.address);
      
      await socialToken.connect(minter).burnFrom(addr1.address, amount, "Test burn");
      
      expect(await socialToken.balanceOf(addr1.address)).to.equal(initialBalance.sub(amount));
    });

    it("Should emit TokensBurned event", async function () {
      const amount = ethers.utils.parseEther("100");
      await expect(socialToken.connect(minter).burnFrom(addr1.address, amount, "Test burn"))
        .to.emit(socialToken, "TokensBurned")
        .withArgs(addr1.address, amount, "Test burn");
    });
  });

  describe("Pausing", function () {
    it("Should allow pauser to pause", async function () {
      await socialToken.pause();
      expect(await socialToken.paused()).to.be.true;
    });

    it("Should not allow non-pauser to pause", async function () {
      await expect(socialToken.connect(addr1).pause())
        .to.be.revertedWith("AccessControl: account " + addr1.address.toLowerCase() + " is missing role " + await socialToken.PAUSER_ROLE());
    });

    it("Should prevent transfers when paused", async function () {
      const amount = ethers.utils.parseEther("1000");
      await socialToken.connect(minter).mint(addr1.address, amount, "Test mint");
      
      await socialToken.pause();
      
      await expect(
        socialToken.connect(addr1).transfer(addr2.address, amount)
      ).to.be.revertedWith("Pausable: paused");
    });

    it("Should allow unpausing", async function () {
      await socialToken.pause();
      await socialToken.unpause();
      expect(await socialToken.paused()).to.be.false;
    });
  });

  describe("Distribution Info", function () {
    it("Should return correct distribution information", async function () {
      const info = await socialToken.getDistributionInfo();
      
      expect(info.maxSupply).to.equal(ethers.utils.parseEther("1000000000"));
      expect(info.initialSupply).to.equal(ethers.utils.parseEther("100000000"));
      expect(info.communityRewards).to.equal(ethers.utils.parseEther("400000000"));
      expect(info.teamAllocation).to.equal(ethers.utils.parseEther("150000000"));
      expect(info.treasury).to.equal(ethers.utils.parseEther("200000000"));
      expect(info.liquidity).to.equal(ethers.utils.parseEther("100000000"));
      expect(info.ecosystem).to.equal(ethers.utils.parseEther("150000000"));
    });
  });

  describe("Vesting Contract Management", function () {
    it("Should allow governance to set vesting contracts", async function () {
      await socialToken.setVestingContract("team", addr1.address);
      expect(await socialToken.teamVesting()).to.equal(addr1.address);
    });

    it("Should not allow non-governance to set vesting contracts", async function () {
      await expect(
        socialToken.connect(addr1).setVestingContract("team", addr2.address)
      ).to.be.revertedWith("AccessControl: account " + addr1.address.toLowerCase() + " is missing role " + await socialToken.GOVERNANCE_ROLE());
    });

    it("Should emit VestingContractSet event", async function () {
      await expect(socialToken.setVestingContract("team", addr1.address))
        .to.emit(socialToken, "VestingContractSet")
        .withArgs("team", addr1.address);
    });
  });
});
