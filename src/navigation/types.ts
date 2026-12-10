import type { NavigatorScreenParams } from '@react-navigation/native';
import type {
  NativeStackNavigationProp,
  NativeStackScreenProps,
} from '@react-navigation/native-stack';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';

export type RootStackParamList = {
  Auth: NavigatorScreenParams<AuthStackParamList>;
  App: NavigatorScreenParams<AuthenticatedStackParamList>;
};

export type AuthStackParamList = {
  Login: undefined;
  SignUp: undefined;
};

export type AuthenticatedStackParamList = {
  Main: NavigatorScreenParams<MainTabParamList>;
  Conversation: {
    id: string;
    name?: string;
    imageUrl?: string;
    /** Scroll to this message once; `at` makes repeated jumps to the same seq distinct. */
    jump?: { seq: number; at: number };
  };
  NewMessage: undefined;
  NewGroupMessage: undefined;
  UserProfile: { id: string };
  CreatePost: { uri: string; mediaType?: 'image' | 'video' };
  CreateStory: { uri: string; mediaType?: 'image' | 'video' };
  CreateReel: { uri: string; mediaType?: 'image' | 'video' };
  Story: { userId: string; userIds?: string[] };
  MyActiveStory: undefined;
  CameraScreen: undefined;
  DetailMedia: {
    uri: string;
    mediaType?: 'image' | 'video';
    thumbnail?: string;
  };
  Setting: undefined;
  ConversationDetail: { id: string; name?: string; imageUrl?: string };
  EditProfile: undefined;
  ConversationNickname: { id: string };
  ConversationPinned: { id: string };
  ConversationSearch: { id: string };
  ConversationMedia: { conversationId: string };
};

export type MainTabParamList = {
  HomeScreen: undefined;
  Reels: undefined;
  Message: undefined;
  Explore: undefined;
  Profile: undefined;
};

declare global {
  namespace ReactNavigation {
    interface RootParamList extends RootStackParamList {}
  }
}

export type AuthScreenProps<T extends keyof AuthStackParamList> =
  NativeStackScreenProps<AuthStackParamList, T>;

export type AuthenticatedScreenProps<
  T extends keyof AuthenticatedStackParamList,
> = NativeStackScreenProps<AuthenticatedStackParamList, T>;

export type MainTabScreenProps<T extends keyof MainTabParamList> =
  BottomTabScreenProps<MainTabParamList, T>;

export type AppNavigationProp =
  NativeStackNavigationProp<AuthenticatedStackParamList>;
