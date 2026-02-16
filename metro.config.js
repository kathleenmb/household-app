const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Excluir módulos de Node.js que no deben ser incluidos en el bundle de React Native
config.resolver.blacklistRE = [
  /node_modules\/better-sqlite3\//,
  /node_modules\/@react-native\/gradle-plugin\//,
];

// Excluir extensiones de archivo que no son necesarias en React Native
config.resolver.assetExts.push(
  'db',
  'sqlite',
  'sqlite3'
);

module.exports = config;
