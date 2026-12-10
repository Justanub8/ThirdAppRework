import type vi from '../vi/feed';

const feed: typeof vi = {
  post: {
    suggested: 'Suggested for you',
    following: 'Following',
    follow: 'Follow',
    collapse: 'Show less',
    seeMore: 'See more',
    viewAllComments: 'View all {{count}} comments',
    videoUnavailable: "Can't play this content",
  },
  comment: {
    reply: 'Reply',
    viewMoreReplies: 'View {{count}} more replies',
    title: 'Comments',
    placeholder: 'Join the conversation...',
    send: 'Send',
    empty: 'No comments yet',
    beFirst: 'Be the first to comment!',
    createFailed: "Couldn't post your comment",
  },
  tabs: {
    emptyPosts: 'No posts yet',
    emptyReels: 'No reels yet',
    emptyReposts: 'No reposts yet',
    emptyShares: 'Nothing shared yet',
    emptyDefault: 'No content',
  },
  reel: {
    following: 'Following',
    follow: 'Follow',
    videoUnavailable: "Can't play this content",
    imageUnavailable: "Can't load this image",
  },
  home: {
    yourStory: 'Your story',
  },
  explore: {
    searchPlaceholder: 'Search',
  },
  mutations: {
    likeError: "Couldn't like this",
    unlikeError: "Couldn't remove your like",
    repostError: "Couldn't repost this",
    unrepostError: "Couldn't remove your repost",
    bookmarkError: "Couldn't save this",
    unbookmarkError: "Couldn't remove this from saved",
    followError: "Couldn't follow this account",
    unfollowError: "Couldn't unfollow this account",
    createPostError: "Couldn't create post",
    createCommentError: "Couldn't post comment",
  },
  message: {
    missing: 'This message no longer exists',
    deleted: 'This message was deleted',
    video: 'Video',
    image: 'Photo',
  },
};

export default feed;
