import type vi from '../vi/profile';

const profile: typeof vi = {
  edit: {
    title: 'Edit profile',
    save: 'Save',
    changeAvatar: 'Change profile photo',
    nameLabel: 'Name',
    namePlaceholder: 'Enter your name',
    usernameLabel: 'Username',
    usernamePlaceholder: 'Enter username',
    usernameRequired: 'Username cannot be empty',
    updateSuccess: 'Profile updated successfully!',
    updateFailed: 'Could not update profile',
  },
  stats: {
    posts: 'posts',
    followers: 'followers',
    following: 'following',
  },
  own: {
    editProfile: 'Edit',
    shareProfile: 'Share profile',
  },
  userProfile: {
    following: 'Following',
    requested: 'Requested',
    follow: 'Follow',
    message: 'Message',
    privateAccount: 'This account is private',
    privateHint: 'Follow this account to see their posts and reels.',
  },
  followPopUp: {
    followersTab: 'Followers ({{count}})',
    followingTab: 'Following ({{count}})',
    noFollowers: 'No followers yet',
    noFollowing: 'Not following anyone yet',
  },
  storyViewer: {
    noStories: 'No stories',
    back: 'Back',
    cannotPlay: 'Unable to play content',
    noContent: 'No content to display',
    yourStory: 'Your story',
    views: 'Views ({{count}})',
    send: 'Send',
    more: 'More',
    messagePlaceholder: 'Send message...',
  },
};

export default profile;
