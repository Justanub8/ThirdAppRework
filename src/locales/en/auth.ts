import type vi from '../vi/auth';

const auth: typeof vi = {
  login: {
    email: 'Email',
    password: 'Password',
    forgotPassword: 'Forgot Password?',
    submit: 'Log in',
    withFacebook: 'Log in with Facebook',
    or: 'OR',
    noAccount: "Don't have an account?",
    signUpLink: 'Sign up.',
  },
  signUp: {
    withFacebook: 'Log in with Facebook',
    or: 'OR',
    emailOrMobile: 'Mobile number or email',
    fullname: 'Full name',
    username: 'Username',
    password: 'Password',
    submit: 'Sign up',
    submitting: 'Signing up...',
    agreePrefix: 'By signing up, you agree to our',
    termsAndDataPolicy: 'Terms, Data Policy',
    and: 'and',
    cookiesPolicy: 'Cookies Policy',
  },
  errors: {
    signUpTitle: 'Sign-up error',
    signUpFailed: 'Sign-up failed',
    signUpMissingFields: 'Please fill in all fields',
    loginTitle: 'Login error',
    loginFailed: 'Login failed',
    loginMissingFields: 'Please enter your email and password',
  },
};

export default auth;
