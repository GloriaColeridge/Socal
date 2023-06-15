// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/token/ERC20/extensions/ERC20Burnable.sol";
import "@openzeppelin/contracts/token/ERC20/extensions/ERC20Pausable.sol";
import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";

/**
 * @title SocialToken
 * @dev ERC20 token for the blockchain social platform
 * Features: minting, burning, pausing, role-based access control
 */
contract SocialToken is ERC20, ERC20Burnable, ERC20Pausable, AccessControl, ReentrancyGuard {
    bytes32 public constant MINTER_ROLE = keccak256("MINTER_ROLE");
    bytes32 public constant PAUSER_ROLE = keccak256("PAUSER_ROLE");
    bytes32 public constant GOVERNANCE_ROLE = keccak256("GOVERNANCE_ROLE");

    uint256 public constant MAX_SUPPLY = 1000000000 * 10**18; // 1 billion tokens
    uint256 public constant INITIAL_SUPPLY = 100000000 * 10**18; // 100 million tokens

    // Token distribution
    uint256 public constant COMMUNITY_REWARDS = 400000000 * 10**18; // 40%
    uint256 public constant TEAM_ALLOCATION = 150000000 * 10**18; // 15%
    uint256 public constant TREASURY = 200000000 * 10**18; // 20%
    uint256 public constant LIQUIDITY = 100000000 * 10**18; // 10%
    uint256 public constant ECOSYSTEM = 150000000 * 10**18; // 15%

    // Vesting contracts
    address public teamVesting;
    address public treasuryVesting;
    address public ecosystemVesting;

    // Events
    event TokensMinted(address indexed to, uint256 amount, string reason);
    event TokensBurned(address indexed from, uint256 amount, string reason);
    event VestingContractSet(string indexed type_, address indexed contract_);

    constructor() ERC20("BlockSocial Token", "SOCIAL") {
        _setupRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _setupRole(MINTER_ROLE, msg.sender);
        _setupRole(PAUSER_ROLE, msg.sender);
        _setupRole(GOVERNANCE_ROLE, msg.sender);

        // Mint initial supply to deployer for distribution
        _mint(msg.sender, INITIAL_SUPPLY);
    }

    /**
     * @dev Mint tokens to a specific address
     * @param to Address to mint tokens to
     * @param amount Amount of tokens to mint
     * @param reason Reason for minting (for tracking)
     */
    function mint(address to, uint256 amount, string calldata reason) 
        external 
        onlyRole(MINTER_ROLE) 
        nonReentrant 
    {
        require(totalSupply() + amount <= MAX_SUPPLY, "SocialToken: Max supply exceeded");
        _mint(to, amount);
        emit TokensMinted(to, amount, reason);
    }

    /**
     * @dev Burn tokens from a specific address
     * @param from Address to burn tokens from
     * @param amount Amount of tokens to burn
     * @param reason Reason for burning (for tracking)
     */
    function burnFrom(address from, uint256 amount, string calldata reason) 
        external 
        onlyRole(MINTER_ROLE) 
        nonReentrant 
    {
        _burn(from, amount);
        emit TokensBurned(from, amount, reason);
    }

    /**
     * @dev Pause token transfers
     */
    function pause() external onlyRole(PAUSER_ROLE) {
        _pause();
    }

    /**
     * @dev Unpause token transfers
     */
    function unpause() external onlyRole(PAUSER_ROLE) {
        _unpause();
    }

    /**
     * @dev Set vesting contract addresses
     * @param type_ Type of vesting contract
     * @param contract_ Address of the vesting contract
     */
    function setVestingContract(string calldata type_, address contract_) 
        external 
        onlyRole(GOVERNANCE_ROLE) 
    {
        if (keccak256(bytes(type_)) == keccak256("team")) {
            teamVesting = contract_;
        } else if (keccak256(bytes(type_)) == keccak256("treasury")) {
            treasuryVesting = contract_;
        } else if (keccak256(bytes(type_)) == keccak256("ecosystem")) {
            ecosystemVesting = contract_;
        }
        
        emit VestingContractSet(type_, contract_);
    }

    /**
     * @dev Get token distribution info
     */
    function getDistributionInfo() external pure returns (
        uint256 maxSupply,
        uint256 initialSupply,
        uint256 communityRewards,
        uint256 teamAllocation,
        uint256 treasury,
        uint256 liquidity,
        uint256 ecosystem
    ) {
        return (
            MAX_SUPPLY,
            INITIAL_SUPPLY,
            COMMUNITY_REWARDS,
            TEAM_ALLOCATION,
            TREASURY,
            LIQUIDITY,
            ECOSYSTEM
        );
    }

    // Override required by Solidity
    function _beforeTokenTransfer(
        address from,
        address to,
        uint256 amount
    ) internal override(ERC20, ERC20Pausable) {
        super._beforeTokenTransfer(from, to, amount);
    }
}
