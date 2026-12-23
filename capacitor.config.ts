import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.tradevault.journal.next',
  appName: 'Vlo Journal',
  webDir: 'dist',
  backgroundColor: '#050607',
  server: {
    androidScheme: 'https'
  },
  plugins: {
    SystemBars: {
      insetsHandling: 'disable',
      style: 'DARK',
      hidden: false
    },
    LocalNotifications: {
      smallIcon: 'ic_stat_vlo',
      iconColor: '#1769E8'
    }
  }
};

export default config;
