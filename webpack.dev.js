const path = require('path');
const { merge } = require('webpack-merge');
const common = require('./webpack.common.js');
const webpack = require('webpack');

module.exports = merge(common, {
  mode: 'development',
  output: { // the big bundle.js is defined here and will be created in dist/ folder
    path: path.resolve(__dirname, 'dist-dev')
  },
  devtool: 'inline-source-map',
  plugins: [
    new webpack.DefinePlugin({
      PAPRIKA_WS_BASE_URL: JSON.stringify('https://qualinka-dev.idref.fr'),
      PAPRIKA_ENV: JSON.stringify('dev'),
    }),
  ]
});
