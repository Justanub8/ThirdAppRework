import type vi from '../vi/create';

const create: typeof vi = {
  success: 'Success',
  cannotPlay: 'Unable to play content',
  post: {
    newVideoCaption: 'New video',
    newPostCaption: 'New post',
    createSuccess: 'Post created successfully!',
    createFailed: 'Could not create post',
    captionPlaceholder: 'Write a caption',
  },
  reel: {
    createSuccess: 'Reel created successfully!',
    createFailed: 'Could not create reel',
    reelButton: 'Reel',
    mutationError: 'Failed to create reel',
  },
  story: {
    createSuccess: 'Story created successfully!',
    createFailed: 'Could not create story',
    mutationError: 'Failed to create story',
  },
  camera: {
    notice: 'Notice',
    flashUnsupported: 'This camera does not support flash',
    photoFailed: 'Could not take photo. Please try again.',
    videoFailed: 'Could not record video. Please try again.',
    videoStartFailed: 'Could not start recording.',
    permissionNeeded: 'The app needs camera access',
    grantPermission: 'Grant camera access',
    searching: 'Looking for a camera...',
  },
  sheet: {
    title: 'Create',
    post: 'Post',
    story: 'Story',
    highlight: 'Highlight',
    live: 'Live video',
    reel: 'Reels',
  },
  media: {
    uploadFailed: 'Upload failed: {{status}}',
    downloadFailed: 'Download failed',
    savedVideo: 'Video saved to your library!',
    savedPhoto: 'Photo saved to your library!',
    saveFailed: 'Could not save to your device. Please try again later.',
    noLibraryPermission: 'The app does not have access to your photo library.',
  },
};

export default create;
