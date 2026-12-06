const path = require('path');
const { merge } = require('webpack-merge');
const common = require('./webpack.common.js');
const webpack = require('webpack');

// Demo build : the Qualinka web services are called on the same origin as the page,
// where scripts/demo.mjs answers them from the recorded responses of the tests.
module.exports = merge(common, {
  mode: 'development',
  output: {
    path: path.resolve(__dirname, 'dist-demo')
  },
  devtool: 'inline-source-map',
  plugins: [
    new webpack.DefinePlugin({
      PAPRIKA_WS_BASE_URL: JSON.stringify(''),
      PAPRIKA_ENV: JSON.stringify('demo'),
    }),
  ]
});
