module.exports = {
  preset: '@react-native/jest-preset',
  // Packages published only as ES modules.
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?|react-native-navigation|immer|@reduxjs|react-redux|redux)/)',
  ],
};
