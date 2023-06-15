// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/governance/Governor.sol";
import "@openzeppelin/contracts/governance/extensions/GovernorSettings.sol";
import "@openzeppelin/contracts/governance/extensions/GovernorCountingSimple.sol";
import "@openzeppelin/contracts/governance/extensions/GovernorVotes.sol";
import "@openzeppelin/contracts/governance/extensions/GovernorVotesQuorumFraction.sol";
import "@openzeppelin/contracts/governance/extensions/GovernorTimelockControl.sol";
import "@openzeppelin/contracts/access/AccessControl.sol";
import "../tokens/SocialToken.sol";

/**
 * @title Governance
 * @dev DAO governance contract for the blockchain social platform
 * Allows token holders to vote on platform proposals
 */
contract Governance is 
    Governor,
    GovernorSettings,
    GovernorCountingSimple,
    GovernorVotes,
    GovernorVotesQuorumFraction,
    GovernorTimelockControl,
    AccessControl
{
    bytes32 public constant PROPOSER_ROLE = keccak256("PROPOSER_ROLE");
    bytes32 public constant EXECUTOR_ROLE = keccak256("EXECUTOR_ROLE");
    bytes32 public constant CANCELLER_ROLE = keccak256("CANCELLER_ROLE");

    // Platform contracts
    address public socialPlatform;
    address public socialToken;

    // Proposal categories
    enum ProposalCategory {
        PLATFORM_UPGRADE,
        TOKEN_ECONOMICS,
        FEATURE_ADDITION,
        PARAMETER_CHANGE,
        TREASURY_MANAGEMENT,
        COMMUNITY_INITIATIVE
    }

    // Events
    event ProposalCreated(
        uint256 indexed proposalId,
        address indexed proposer,
        ProposalCategory category,
        string title,
        string description
    );
    event ProposalExecuted(uint256 indexed proposalId, address indexed executor);
    event ProposalCancelled(uint256 indexed proposalId, address indexed canceller);

    constructor(
        address _token,
        address _timelock,
        address _socialPlatform
    )
        Governor("BlockSocial Governance")
        GovernorSettings(
            1, // voting delay (1 block)
            172800, // voting period (2 days)
            0 // proposal threshold (0 tokens)
        )
        GovernorVotes(IVotes(_token))
        GovernorVotesQuorumFraction(4) // 4% quorum
        GovernorTimelockControl(ITimelockController(_timelock))
    {
        socialToken = _token;
        socialPlatform = _socialPlatform;
        
        _setupRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _setupRole(PROPOSER_ROLE, msg.sender);
        _setupRole(EXECUTOR_ROLE, msg.sender);
        _setupRole(CANCELLER_ROLE, msg.sender);
    }

    /**
     * @dev Create a new proposal
     * @param targets Array of target addresses for calls
     * @param values Array of values for calls
     * @param calldatas Array of calldata for calls
     * @param description Description of the proposal
     * @param category Category of the proposal
     * @param title Title of the proposal
     */
    function propose(
        address[] memory targets,
        uint256[] memory values,
        bytes[] memory calldatas,
        string memory description,
        ProposalCategory category,
        string memory title
    ) public override returns (uint256) {
        uint256 proposalId = super.propose(targets, values, calldatas, description);
        
        emit ProposalCreated(proposalId, msg.sender, category, title, description);
        
        return proposalId;
    }

    /**
     * @dev Execute a proposal
     * @param proposalId ID of the proposal to execute
     */
    function execute(
        address[] memory targets,
        uint256[] memory values,
        bytes[] memory calldatas,
        bytes32 descriptionHash
    ) public payable override returns (uint256) {
        uint256 proposalId = super.execute(targets, values, calldatas, descriptionHash);
        
        emit ProposalExecuted(proposalId, msg.sender);
        
        return proposalId;
    }

    /**
     * @dev Cancel a proposal
     * @param proposalId ID of the proposal to cancel
     */
    function cancel(
        address[] memory targets,
        uint256[] memory values,
        bytes[] memory calldatas,
        bytes32 descriptionHash
    ) public override returns (uint256) {
        require(
            hasRole(CANCELLER_ROLE, msg.sender) || 
            hasRole(DEFAULT_ADMIN_ROLE, msg.sender),
            "Not authorized to cancel"
        );
        
        uint256 proposalId = super.cancel(targets, values, calldatas, descriptionHash);
        
        emit ProposalCancelled(proposalId, msg.sender);
        
        return proposalId;
    }

    /**
     * @dev Get proposal state
     * @param proposalId ID of the proposal
     */
    function getProposalState(uint256 proposalId) external view returns (ProposalState) {
        return state(proposalId);
    }

    /**
     * @dev Get proposal votes
     * @param proposalId ID of the proposal
     */
    function getProposalVotes(uint256 proposalId) external view returns (
        uint256 againstVotes,
        uint256 forVotes,
        uint256 abstainVotes
    ) {
        ProposalVote memory vote = proposalVotes(proposalId);
        return (vote.againstVotes, vote.forVotes, vote.abstainVotes);
    }

    /**
     * @dev Check if a user can vote on a proposal
     * @param proposalId ID of the proposal
     * @param account Address of the user
     */
    function canVote(uint256 proposalId, address account) external view returns (bool) {
        return hasVoted(proposalId, account) == false && 
               getVotes(account, proposalSnapshot(proposalId)) > 0;
    }

    /**
     * @dev Get voting power of an account at a specific block
     * @param account Address of the account
     * @param blockNumber Block number to check
     */
    function getVotingPower(address account, uint256 blockNumber) external view returns (uint256) {
        return getVotes(account, blockNumber);
    }

    /**
     * @dev Get current voting power of an account
     * @param account Address of the account
     */
    function getCurrentVotingPower(address account) external view returns (uint256) {
        return getVotes(account, block.number);
    }

    /**
     * @dev Get total voting power at a specific block
     * @param blockNumber Block number to check
     */
    function getTotalVotingPower(uint256 blockNumber) external view returns (uint256) {
        return getPastTotalSupply(blockNumber);
    }

    /**
     * @dev Get quorum required for a proposal
     * @param blockNumber Block number to check
     */
    function getQuorum(uint256 blockNumber) external view returns (uint256) {
        return quorum(blockNumber);
    }

    // Override required functions
    function votingDelay() public view override(IGovernor, GovernorSettings) returns (uint256) {
        return super.votingDelay();
    }

    function votingPeriod() public view override(IGovernor, GovernorSettings) returns (uint256) {
        return super.votingPeriod();
    }

    function quorum(uint256 blockNumber) public view override(IGovernor, GovernorVotesQuorumFraction) returns (uint256) {
        return super.quorum(blockNumber);
    }

    function state(uint256 proposalId) public view override(IGovernor, GovernorTimelockControl) returns (ProposalState) {
        return super.state(proposalId);
    }

    function propose(
        address[] memory targets,
        uint256[] memory values,
        bytes[] memory calldatas,
        string memory description
    ) public override(IGovernor, Governor) returns (uint256) {
        return super.propose(targets, values, calldatas, description);
    }

    function proposalThreshold() public view override(Governor, GovernorSettings) returns (uint256) {
        return super.proposalThreshold();
    }
}
