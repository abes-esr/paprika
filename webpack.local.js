const { merge } = require('webpack-merge');
const common = require('./webpack.common.js');
const webpack = require('webpack');

module.exports = merge(common, {
  mode: 'development',
  devtool: 'inline-source-map',
  devServer: {
    static: './dist',
    compress: true,
    port: 3000
  },
  plugins: [
    new webpack.DefinePlugin({
      // PAPRIKA_WS_BASE_URL is an absolute URL for local dev because local developement environment
      // do not have any proxified web services so we have to rely on test,dev or prod paprika servers
      // (by default we use the dev server but it can be changed here)
      PAPRIKA_WS_BASE_URL: JSON.stringify('https://qualinka.idref.fr'),
      // PAPRIKA_WS_BASE_URL: JSON.stringify('https://qualinka-dev.idref.fr'),
      PAPRIKA_ENV: JSON.stringify('local'),
    }),
  ]
});
