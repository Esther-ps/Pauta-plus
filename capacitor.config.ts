import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'plus.pauta.app',
  appName: 'pauta+',
  webDir: 'dist',
  android: {
    backgroundColor: '#070F1F',
  },
  ios: {
    backgroundColor: '#070F1F',
  },
  plugins: {
    CapacitorSQLite: {
      iosDatabaseLocation: 'Library/CapacitorDatabase',
    },
  },
};

export default config;