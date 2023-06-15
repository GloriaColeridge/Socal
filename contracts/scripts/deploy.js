const { ethers } = require("hardhat");

async function main() {
  console.log("🚀 Starting deployment of BlockSocial contracts...");

  // Get the deployer account
  const [deployer] = await ethers.getSigners();
  console.log("Deploying contracts with account:", deployer.address);
  console.log("Account balance:", (await deployer.getBalance()).toString());

  // Deploy SocialToken
  console.log("\n📝 Deploying SocialToken...");
  const SocialToken = await ethers.getContractFactory("SocialToken");
  const socialToken = await SocialToken.deploy();
  await socialToken.deployed();
  console.log("SocialToken deployed to:", socialToken.address);

  // Deploy SocialPlatform
  console.log("\n🏗️ Deploying SocialPlatform...");
  const SocialPlatform = await ethers.getContractFactory("SocialPlatform");
  const socialPlatform = await SocialPlatform.deploy(socialToken.address);
  await socialPlatform.deployed();
  console.log("SocialPlatform deployed to:", socialPlatform.address);

  // Grant MINTER_ROLE to SocialPlatform
  console.log("\n🔑 Granting MINTER_ROLE to SocialPlatform...");
  const MINTER_ROLE = await socialToken.MINTER_ROLE();
  await socialToken.grantRole(MINTER_ROLE, socialPlatform.address);
  console.log("MINTER_ROLE granted successfully");

  // Deploy TimelockController for governance
  console.log("\n⏰ Deploying TimelockController...");
  const TimelockController = await ethers.getContractFactory("TimelockController");
  const timelock = await TimelockController.deploy(
    3600, // min delay (1 hour)
    [deployer.address], // proposers
    [deployer.address], // executors
    deployer.address // admin
  );
  await timelock.deployed();
  console.log("TimelockController deployed to:", timelock.address);

  // Deploy Governance
  console.log("\n🗳️ Deploying Governance...");
  const Governance = await ethers.getContractFactory("Governance");
  const governance = await Governance.deploy(
    socialToken.address,
    timelock.address,
    socialPlatform.address
  );
  await governance.deployed();
  console.log("Governance deployed to:", governance.address);

  // Transfer ownership of SocialToken to TimelockController
  console.log("\n🔄 Transferring SocialToken ownership to TimelockController...");
  const DEFAULT_ADMIN_ROLE = await socialToken.DEFAULT_ADMIN_ROLE();
  await socialToken.grantRole(DEFAULT_ADMIN_ROLE, timelock.address);
  await socialToken.revokeRole(DEFAULT_ADMIN_ROLE, deployer.address);
  console.log("SocialToken ownership transferred");

  // Transfer ownership of SocialPlatform to TimelockController
  console.log("\n🔄 Transferring SocialPlatform ownership to TimelockController...");
  const ADMIN_ROLE = await socialPlatform.ADMIN_ROLE();
  await socialPlatform.grantRole(ADMIN_ROLE, timelock.address);
  await socialPlatform.revokeRole(ADMIN_ROLE, deployer.address);
  console.log("SocialPlatform ownership transferred");

  // Deploy and configure vesting contracts (placeholder)
  console.log("\n📊 Setting up token distribution...");
  const distributionInfo = await socialToken.getDistributionInfo();
  console.log("Token distribution:", {
    maxSupply: ethers.utils.formatEther(distributionInfo.maxSupply),
    initialSupply: ethers.utils.formatEther(distributionInfo.initialSupply),
    communityRewards: ethers.utils.formatEther(distributionInfo.communityRewards),
    teamAllocation: ethers.utils.formatEther(distributionInfo.teamAllocation),
    treasury: ethers.utils.formatEther(distributionInfo.treasury),
    liquidity: ethers.utils.formatEther(distributionInfo.liquidity),
    ecosystem: ethers.utils.formatEther(distributionInfo.ecosystem)
  });

  // Save deployment info
  const deploymentInfo = {
    network: await ethers.provider.getNetwork(),
    deployer: deployer.address,
    contracts: {
      SocialToken: socialToken.address,
      SocialPlatform: socialPlatform.address,
      TimelockController: timelock.address,
      Governance: governance.address
    },
    roles: {
      MINTER_ROLE: MINTER_ROLE,
      ADMIN_ROLE: ADMIN_ROLE,
      DEFAULT_ADMIN_ROLE: DEFAULT_ADMIN_ROLE
    },
    deploymentTime: new Date().toISOString()
  };

  console.log("\n✅ Deployment completed successfully!");
  console.log("\n📋 Deployment Summary:");
  console.log("====================");
  console.log(`Network: ${deploymentInfo.network.name} (${deploymentInfo.network.chainId})`);
  console.log(`Deployer: ${deploymentInfo.deployer}`);
  console.log(`SocialToken: ${deploymentInfo.contracts.SocialToken}`);
  console.log(`SocialPlatform: ${deploymentInfo.contracts.SocialPlatform}`);
  console.log(`TimelockController: ${deploymentInfo.contracts.TimelockController}`);
  console.log(`Governance: ${deploymentInfo.contracts.Governance}`);
  console.log(`Deployment Time: ${deploymentInfo.deploymentTime}`);

  // Verify contracts on Etherscan (if not on local network)
  if (deploymentInfo.network.chainId !== 31337) {
    console.log("\n🔍 Verifying contracts on Etherscan...");
    try {
      await hre.run("verify:verify", {
        address: socialToken.address,
        constructorArguments: []
      });
      console.log("SocialToken verified on Etherscan");
    } catch (error) {
      console.log("Failed to verify SocialToken:", error.message);
    }

    try {
      await hre.run("verify:verify", {
        address: socialPlatform.address,
        constructorArguments: [socialToken.address]
      });
      console.log("SocialPlatform verified on Etherscan");
    } catch (error) {
      console.log("Failed to verify SocialPlatform:", error.message);
    }
  }

  console.log("\n🎉 All contracts deployed and configured!");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Deployment failed:", error);
    process.exit(1);
  });
