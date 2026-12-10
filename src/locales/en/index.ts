import type vi from '../vi';
import auth from './auth';
import common from './common';
import conversationDetail from './conversationDetail';
import create from './create';
import feed from './feed';
import messaging from './messaging';
import profile from './profile';
import settings from './settings';

const en: typeof vi = {
  auth,
  common,
  conversationDetail,
  create,
  feed,
  messaging,
  profile,
  settings,
};

export default en;
