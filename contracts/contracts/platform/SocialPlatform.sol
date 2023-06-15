// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/security/Pausable.sol";
import "@openzeppelin/contracts/utils/Counters.sol";
import "./SocialToken.sol";

/**
 * @title SocialPlatform
 * @dev Main contract for the blockchain social platform
 * Handles posts, interactions, and token rewards
 */
contract SocialPlatform is AccessControl, ReentrancyGuard, Pausable {
    using Counters for Counters.Counter;

    bytes32 public constant ADMIN_ROLE = keccak256("ADMIN_ROLE");
    bytes32 public constant MODERATOR_ROLE = keccak256("MODERATOR_ROLE");
    bytes32 public constant REWARD_MANAGER_ROLE = keccak256("REWARD_MANAGER_ROLE");

    // Counters
    Counters.Counter private _postIds;
    Counters.Counter private _commentIds;

    // Token contract
    SocialToken public socialToken;

    // Platform settings
    uint256 public constant MIN_POST_LENGTH = 1;
    uint256 public constant MAX_POST_LENGTH = 2000;
    uint256 public constant MAX_COMMENT_LENGTH = 1000;
    
    // Reward settings
    uint256 public constant LIKE_REWARD = 1 * 10**18; // 1 token
    uint256 public constant COMMENT_REWARD = 2 * 10**18; // 2 tokens
    uint256 public constant SHARE_REWARD = 3 * 10**18; // 3 tokens
    uint256 public constant POST_REWARD = 5 * 10**18; // 5 tokens
    uint256 public constant TIP_MULTIPLIER = 100; // 1% of tip goes to platform

    // Data structures
    struct Post {
        uint256 id;
        address author;
        string content;
        string ipfsHash;
        uint256 timestamp;
        uint256 likes;
        uint256 comments;
        uint256 shares;
        uint256 tips;
        bool isDeleted;
        mapping(address => bool) likedBy;
        mapping(address => bool) sharedBy;
    }

    struct Comment {
        uint256 id;
        uint256 postId;
        address author;
        string content;
        uint256 timestamp;
        uint256 likes;
        bool isDeleted;
        mapping(address => bool) likedBy;
    }

    // Storage
    mapping(uint256 => Post) public posts;
    mapping(uint256 => Comment) public comments;
    mapping(address => uint256[]) public userPosts;
    mapping(address => uint256[]) public userComments;
    mapping(address => uint256) public userRewards;
    mapping(address => uint256) public userSocialScore;

    // Events
    event PostCreated(uint256 indexed postId, address indexed author, string content, string ipfsHash);
    event PostLiked(uint256 indexed postId, address indexed user, address indexed author);
    event PostShared(uint256 indexed postId, address indexed user, address indexed author);
    event PostTipped(uint256 indexed postId, address indexed from, address indexed to, uint256 amount);
    event CommentCreated(uint256 indexed commentId, uint256 indexed postId, address indexed author, string content);
    event CommentLiked(uint256 indexed commentId, address indexed user, address indexed author);
    event PostDeleted(uint256 indexed postId, address indexed author);
    event CommentDeleted(uint256 indexed commentId, address indexed author);
    event RewardsDistributed(address indexed user, uint256 amount, string reason);

    constructor(address _socialToken) {
        _setupRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _setupRole(ADMIN_ROLE, msg.sender);
        _setupRole(MODERATOR_ROLE, msg.sender);
        _setupRole(REWARD_MANAGER_ROLE, msg.sender);
        
        socialToken = SocialToken(_socialToken);
    }

    /**
     * @dev Create a new post
     * @param content Post content
     * @param ipfsHash IPFS hash of the post content
     */
    function createPost(string calldata content, string calldata ipfsHash) 
        external 
        whenNotPaused 
        nonReentrant 
    {
        require(bytes(content).length >= MIN_POST_LENGTH, "Post too short");
        require(bytes(content).length <= MAX_POST_LENGTH, "Post too long");
        require(bytes(ipfsHash).length > 0, "IPFS hash required");

        _postIds.increment();
        uint256 postId = _postIds.current();

        Post storage newPost = posts[postId];
        newPost.id = postId;
        newPost.author = msg.sender;
        newPost.content = content;
        newPost.ipfsHash = ipfsHash;
        newPost.timestamp = block.timestamp;
        newPost.likes = 0;
        newPost.comments = 0;
        newPost.shares = 0;
        newPost.tips = 0;
        newPost.isDeleted = false;

        userPosts[msg.sender].push(postId);

        // Distribute rewards
        _distributeReward(msg.sender, POST_REWARD, "Post creation");

        emit PostCreated(postId, msg.sender, content, ipfsHash);
    }

    /**
     * @dev Like a post
     * @param postId ID of the post to like
     */
    function likePost(uint256 postId) external whenNotPaused nonReentrant {
        require(postId > 0 && postId <= _postIds.current(), "Invalid post ID");
        Post storage post = posts[postId];
        require(!post.isDeleted, "Post deleted");
        require(!post.likedBy[msg.sender], "Already liked");

        post.likedBy[msg.sender] = true;
        post.likes++;

        // Distribute rewards
        _distributeReward(msg.sender, LIKE_REWARD, "Post like");
        _distributeReward(post.author, LIKE_REWARD, "Post liked");

        emit PostLiked(postId, msg.sender, post.author);
    }

    /**
     * @dev Unlike a post
     * @param postId ID of the post to unlike
     */
    function unlikePost(uint256 postId) external whenNotPaused nonReentrant {
        require(postId > 0 && postId <= _postIds.current(), "Invalid post ID");
        Post storage post = posts[postId];
        require(!post.isDeleted, "Post deleted");
        require(post.likedBy[msg.sender], "Not liked");

        post.likedBy[msg.sender] = false;
        post.likes--;

        emit PostLiked(postId, msg.sender, post.author);
    }

    /**
     * @dev Share a post
     * @param postId ID of the post to share
     */
    function sharePost(uint256 postId) external whenNotPaused nonReentrant {
        require(postId > 0 && postId <= _postIds.current(), "Invalid post ID");
        Post storage post = posts[postId];
        require(!post.isDeleted, "Post deleted");
        require(!post.sharedBy[msg.sender], "Already shared");

        post.sharedBy[msg.sender] = true;
        post.shares++;

        // Distribute rewards
        _distributeReward(msg.sender, SHARE_REWARD, "Post share");
        _distributeReward(post.author, SHARE_REWARD, "Post shared");

        emit PostShared(postId, msg.sender, post.author);
    }

    /**
     * @dev Tip a post author
     * @param postId ID of the post to tip
     * @param amount Amount of tokens to tip
     */
    function tipPost(uint256 postId, uint256 amount) external whenNotPaused nonReentrant {
        require(postId > 0 && postId <= _postIds.current(), "Invalid post ID");
        require(amount > 0, "Amount must be positive");
        Post storage post = posts[postId];
        require(!post.isDeleted, "Post deleted");
        require(post.author != msg.sender, "Cannot tip yourself");

        // Transfer tokens
        require(socialToken.transferFrom(msg.sender, post.author, amount), "Transfer failed");
        
        post.tips += amount;

        // Platform fee
        uint256 platformFee = (amount * TIP_MULTIPLIER) / 10000;
        if (platformFee > 0) {
            require(socialToken.transferFrom(msg.sender, address(this), platformFee), "Platform fee transfer failed");
        }

        emit PostTipped(postId, msg.sender, post.author, amount);
    }

    /**
     * @dev Create a comment on a post
     * @param postId ID of the post to comment on
     * @param content Comment content
     */
    function createComment(uint256 postId, string calldata content) 
        external 
        whenNotPaused 
        nonReentrant 
    {
        require(postId > 0 && postId <= _postIds.current(), "Invalid post ID");
        require(bytes(content).length >= 1, "Comment too short");
        require(bytes(content).length <= MAX_COMMENT_LENGTH, "Comment too long");
        Post storage post = posts[postId];
        require(!post.isDeleted, "Post deleted");

        _commentIds.increment();
        uint256 commentId = _commentIds.current();

        Comment storage newComment = comments[commentId];
        newComment.id = commentId;
        newComment.postId = postId;
        newComment.author = msg.sender;
        newComment.content = content;
        newComment.timestamp = block.timestamp;
        newComment.likes = 0;
        newComment.isDeleted = false;

        userComments[msg.sender].push(commentId);
        post.comments++;

        // Distribute rewards
        _distributeReward(msg.sender, COMMENT_REWARD, "Comment creation");
        _distributeReward(post.author, COMMENT_REWARD, "Post commented");

        emit CommentCreated(commentId, postId, msg.sender, content);
    }

    /**
     * @dev Like a comment
     * @param commentId ID of the comment to like
     */
    function likeComment(uint256 commentId) external whenNotPaused nonReentrant {
        require(commentId > 0 && commentId <= _commentIds.current(), "Invalid comment ID");
        Comment storage comment = comments[commentId];
        require(!comment.isDeleted, "Comment deleted");
        require(!comment.likedBy[msg.sender], "Already liked");

        comment.likedBy[msg.sender] = true;
        comment.likes++;

        // Distribute rewards
        _distributeReward(msg.sender, LIKE_REWARD, "Comment like");
        _distributeReward(comment.author, LIKE_REWARD, "Comment liked");

        emit CommentLiked(commentId, msg.sender, comment.author);
    }

    /**
     * @dev Delete a post (only by author or moderator)
     * @param postId ID of the post to delete
     */
    function deletePost(uint256 postId) external {
        require(postId > 0 && postId <= _postIds.current(), "Invalid post ID");
        Post storage post = posts[postId];
        require(!post.isDeleted, "Already deleted");
        require(
            post.author == msg.sender || 
            hasRole(MODERATOR_ROLE, msg.sender) || 
            hasRole(ADMIN_ROLE, msg.sender),
            "Not authorized"
        );

        post.isDeleted = true;
        emit PostDeleted(postId, post.author);
    }

    /**
     * @dev Delete a comment (only by author or moderator)
     * @param commentId ID of the comment to delete
     */
    function deleteComment(uint256 commentId) external {
        require(commentId > 0 && commentId <= _commentIds.current(), "Invalid comment ID");
        Comment storage comment = comments[commentId];
        require(!comment.isDeleted, "Already deleted");
        require(
            comment.author == msg.sender || 
            hasRole(MODERATOR_ROLE, msg.sender) || 
            hasRole(ADMIN_ROLE, msg.sender),
            "Not authorized"
        );

        comment.isDeleted = true;
        emit CommentDeleted(commentId, comment.author);
    }

    /**
     * @dev Distribute rewards to a user
     * @param user Address of the user
     * @param amount Amount of tokens to distribute
     * @param reason Reason for the reward
     */
    function _distributeReward(address user, uint256 amount, string memory reason) internal {
        userRewards[user] += amount;
        userSocialScore[user] += amount;
        
        // Mint tokens to user
        socialToken.mint(user, amount, reason);
        
        emit RewardsDistributed(user, amount, reason);
    }

    /**
     * @dev Get post information
     * @param postId ID of the post
     */
    function getPost(uint256 postId) external view returns (
        uint256 id,
        address author,
        string memory content,
        string memory ipfsHash,
        uint256 timestamp,
        uint256 likes,
        uint256 comments,
        uint256 shares,
        uint256 tips,
        bool isDeleted
    ) {
        require(postId > 0 && postId <= _postIds.current(), "Invalid post ID");
        Post storage post = posts[postId];
        
        return (
            post.id,
            post.author,
            post.content,
            post.ipfsHash,
            post.timestamp,
            post.likes,
            post.comments,
            post.shares,
            post.tips,
            post.isDeleted
        );
    }

    /**
     * @dev Get comment information
     * @param commentId ID of the comment
     */
    function getComment(uint256 commentId) external view returns (
        uint256 id,
        uint256 postId,
        address author,
        string memory content,
        uint256 timestamp,
        uint256 likes,
        bool isDeleted
    ) {
        require(commentId > 0 && commentId <= _commentIds.current(), "Invalid comment ID");
        Comment storage comment = comments[commentId];
        
        return (
            comment.id,
            comment.postId,
            comment.author,
            comment.content,
            comment.timestamp,
            comment.likes,
            comment.isDeleted
        );
    }

    /**
     * @dev Get user's posts
     * @param user Address of the user
     * @param offset Starting index
     * @param limit Number of posts to return
     */
    function getUserPosts(address user, uint256 offset, uint256 limit) 
        external 
        view 
        returns (uint256[] memory) 
    {
        uint256[] memory userPostIds = userPosts[user];
        uint256 length = userPostIds.length;
        
        if (offset >= length) {
            return new uint256[](0);
        }
        
        uint256 end = offset + limit;
        if (end > length) {
            end = length;
        }
        
        uint256[] memory result = new uint256[](end - offset);
        for (uint256 i = offset; i < end; i++) {
            result[i - offset] = userPostIds[i];
        }
        
        return result;
    }

    /**
     * @dev Get total number of posts
     */
    function getTotalPosts() external view returns (uint256) {
        return _postIds.current();
    }

    /**
     * @dev Get total number of comments
     */
    function getTotalComments() external view returns (uint256) {
        return _commentIds.current();
    }

    /**
     * @dev Pause the contract
     */
    function pause() external onlyRole(ADMIN_ROLE) {
        _pause();
    }

    /**
     * @dev Unpause the contract
     */
    function unpause() external onlyRole(ADMIN_ROLE) {
        _unpause();
    }
}
