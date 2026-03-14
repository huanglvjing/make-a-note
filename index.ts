import 'react-native-get-random-values';
import { LogBox } from 'react-native';
import { registerRootComponent } from 'expo';

import App from './App';

// 在应用启动前忽略已知的第三方库警告
LogBox.ignoreLogs([
  'VirtualizedLists should never be nested',
  'Expo AV has been deprecated',
]);

// 完全禁用这些警告（强制方式 - 拦截console.error）
const originalError = console.error;
console.error = (...args: any[]) => {
  const errorString = String(args[0] || '');
  if (
    errorString.includes('VirtualizedLists should never be nested') ||
    errorString.includes('Expo AV has been deprecated')
  ) {
    return;
  }
  originalError.apply(console, args);
};

// registerRootComponent calls AppRegistry.registerComponent('main', () => App);
// It also ensures that whether you load the app in Expo Go or in a native build,
// the environment is set up appropriately
registerRootComponent(App);
