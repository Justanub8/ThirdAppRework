import {
  CommonActions,
  StackActions,
  createNavigationContainerRef,
} from '@react-navigation/native';
import { SheetManager } from 'react-native-actions-sheet';
import { RootStackParamList } from '~/navigation/types';
import { pickMedia } from './mediaPicker';

export const navigationRef = createNavigationContainerRef<RootStackParamList>();
export const Navigation = {
  goBack: () => {
    SheetManager.hideAll();
    if (navigationRef.isReady()) {
      if (navigationRef.canGoBack()) {
        navigationRef.goBack();
      } else {
        navigationRef.navigate('App', {
          screen: 'Main',
          params: {
            screen: 'HomeScreen',
          },
        });
      }
    }
  },

  pop: (count?: number) => {
    SheetManager.hideAll();
    if (navigationRef.isReady()) {
      navigationRef.dispatch(StackActions.pop(count ?? 1));
    }
  },

  goToHomeScreen: () => {
    SheetManager.hideAll();
    if (navigationRef.isReady()) {
      navigationRef.navigate('App', {
        screen: 'Main',
        params: {
          screen: 'HomeScreen',
        },
      });
    }
  },

  goToSignUp: () => {
    SheetManager.hideAll();
    if (navigationRef.isReady()) {
      navigationRef.navigate('Auth', {
        screen: 'SignUp',
      });
    }
  },

  goToReels: () => {
    SheetManager.hideAll();
    if (navigationRef.isReady()) {
      navigationRef.navigate('App', {
        screen: 'Main',
        params: {
          screen: 'Reels',
        },
      });
    }
  },

  goToMessage: () => {
    SheetManager.hideAll();
    if (navigationRef.isReady()) {
      navigationRef.navigate('App', {
        screen: 'Main',
        params: {
          screen: 'Message',
        },
      });
    }
  },

  /** Pop the stack back to the inbox tab (e.g. after deleting a chat). */
  popToMessage: () => {
    SheetManager.hideAll();
    if (navigationRef.isReady()) {
      navigationRef.dispatch(
        StackActions.popTo('Main', { screen: 'Message' }),
      );
    }
  },

  goToExplore: () => {
    SheetManager.hideAll();
    if (navigationRef.isReady()) {
      navigationRef.navigate('App', {
        screen: 'Main',
        params: {
          screen: 'Explore',
        },
      });
    }
  },

  goToProfile: () => {
    SheetManager.hideAll();
    if (navigationRef.isReady()) {
      navigationRef.navigate('App', {
        screen: 'Main',
        params: {
          screen: 'Profile',
        },
      });
    }
  },

  goToConversation: (id: string, name?: string, imageUrl?: string) => {
    SheetManager.hideAll();
    if (navigationRef.isReady()) {
      navigationRef.navigate('App', {
        screen: 'Conversation',
        params: { id, name, imageUrl },
      });
    }
  },

  goToConversationDetail: (id: string, name?: string, imageUrl?: string) => {
    SheetManager.hideAll();
    if (navigationRef.isReady()) {
      navigationRef.navigate('App', {
        screen: 'ConversationDetail',
        params: { id, name, imageUrl },
      });
    }
  },

  goToConversationNickname: (id: string) => {
    SheetManager.hideAll();
    if (navigationRef.isReady()) {
      navigationRef.navigate('App', {
        screen: 'ConversationNickname',
        params: { id },
      });
    }
  },

  /**
   * Open a conversation scrolled to message `seq`. If that chat is already in
   * the stack (e.g. Conversation → Detail → Search), pop back to it and merge
   * the jump into its params; otherwise push it.
   * Relies on `getId` for the Conversation screen in AuthenticatedNavigator.
   */
  goToConversationAt: (
    id: string,
    seq: number,
    name?: string,
    imageUrl?: string,
  ) => {
    SheetManager.hideAll();
    if (navigationRef.isReady()) {
      navigationRef.dispatch(
        CommonActions.navigate({
          name: 'Conversation',
          params: {
            id,
            jump: { seq, at: Date.now() },
            // Omit unknown values so `merge` keeps the open chat's name/avatar.
            ...(name ? { name } : {}),
            ...(imageUrl ? { imageUrl } : {}),
          },
          pop: true,
          merge: true,
        }),
      );
    }
  },

  goToConversationSearch: (id: string) => {
    SheetManager.hideAll();
    if (navigationRef.isReady()) {
      navigationRef.navigate('App', {
        screen: 'ConversationSearch',
        params: { id },
      });
    }
  },

  goToConversationPinned: (id: string) => {
    SheetManager.hideAll();
    if (navigationRef.isReady()) {
      navigationRef.navigate('App', {
        screen: 'ConversationPinned',
        params: { id },
      });
    }
  },

  goToConversationMedia: (conversationId: string) => {
    SheetManager.hideAll();
    if (navigationRef.isReady()) {
      navigationRef.navigate('App', {
        screen: 'ConversationMedia',
        params: { conversationId },
      });
    }
  },

  goToNewMessage: () => {
    SheetManager.hideAll();
    if (navigationRef.isReady()) {
      navigationRef.navigate('App', {
        screen: 'NewMessage',
      });
    }
  },

  goToNewGroupMessage: () => {
    SheetManager.hideAll();
    if (navigationRef.isReady()) {
      navigationRef.navigate('App', {
        screen: 'NewGroupMessage',
      });
    }
  },

  goToUserProfile: (id: string) => {
    SheetManager.hideAll();
    if (navigationRef.isReady()) {
      const currentRoute = navigationRef.getCurrentRoute();
      const currentParams = currentRoute?.params as { id?: string } | undefined;
      if (currentRoute?.name === 'UserProfile' && currentParams?.id === id) {
        return;
      }
      navigationRef.navigate('App', {
        screen: 'UserProfile',
        params: { id },
      });
    }
  },

  goToSelectPostMedia: async () => {
    const media = await pickMedia('all');
    if (media) {
      Navigation.goToCreatePost(media.uri, media.type);
    }
  },

  goToCreatePost: (uri: string, mediaType?: 'image' | 'video') => {
    SheetManager.hideAll();
    if (navigationRef.isReady()) {
      navigationRef.navigate('App', {
        screen: 'CreatePost',
        params: { uri, mediaType },
      });
    }
  },

  goToSelectStoryMedia: async () => {
    const media = await pickMedia('all');
    if (media) {
      Navigation.goToCreateStory(media.uri, media.type);
    }
  },

  goToCreateStory: (uri: string, mediaType?: 'image' | 'video') => {
    SheetManager.hideAll();
    if (navigationRef.isReady()) {
      navigationRef.navigate('App', {
        screen: 'CreateStory',
        params: { uri, mediaType },
      });
    }
  },

  goToSelectReelMedia: async () => {
    const media = await pickMedia('all');
    if (media) {
      Navigation.goToCreateReel(media.uri, media.type);
    }
  },

  goToCreateReel: (uri: string, mediaType?: 'image' | 'video') => {
    SheetManager.hideAll();
    if (navigationRef.isReady()) {
      navigationRef.navigate('App', {
        screen: 'CreateReel',
        params: { uri, mediaType },
      });
    }
  },

  goToStory: (userId: string, userIds?: string[]) => {
    SheetManager.hideAll();
    if (navigationRef.isReady()) {
      navigationRef.navigate('App', {
        screen: 'Story',
        params: { userId, userIds },
      });
    }
  },

  goToMyActiveStory: () => {
    SheetManager.hideAll();
    if (navigationRef.isReady()) {
      navigationRef.navigate('App', {
        screen: 'MyActiveStory',
      });
    }
  },

  goToCameraScreen: () => {
    SheetManager.hideAll();
    if (navigationRef.isReady()) {
      navigationRef.navigate('App', {
        screen: 'CameraScreen',
      });
    }
  },

  goToDetailMedia: (
    uri: string,
    mediaType?: 'image' | 'video',
    thumbnail?: string,
  ) => {
    SheetManager.hideAll();
    if (navigationRef.isReady()) {
      navigationRef.navigate('App', {
        screen: 'DetailMedia',
        params: { uri, mediaType, thumbnail },
      });
    }
  },

  goToSetting: () => {
    SheetManager.hideAll();
    if (navigationRef.isReady()) {
      navigationRef.navigate('App', {
        screen: 'Setting',
      });
    }
  },

  goToEditProfile: () => {
    SheetManager.hideAll();
    if (navigationRef.isReady()) {
      navigationRef.navigate('App', {
        screen: 'EditProfile',
      });
    }
  },
};
