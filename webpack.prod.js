const path = require('path');
const { merge } = require('webpack-merge');
const common = require('./webpack.common.js');
const webpack = require('webpack');
const TerserPlugin = require('terser-webpack-plugin');
const CssMinimizerPlugin = require("css-minimizer-webpack-plugin");

module.exports = merge(common, {
  mode: 'production',
  output: { // the big bundle.js is defined here and will be created in dist/ folder
    path: path.resolve(__dirname, 'dist-prod')
  },
  
  plugins: [
    new webpack.DefinePlugin({
      PAPRIKA_WS_BASE_URL: JSON.stringify('https://qualinka.idref.fr'),
      PAPRIKA_ENV: JSON.stringify('prod'),
    }),
  ],

  optimization: {
    minimizer: [
      new TerserPlugin({
        terserOptions: {
          compress: {
            // remove any console.log in the code (nice for production env)
            drop_console: true,
          }
        }
      }),
      // only our CSS bundle : the copied third-party CSS is served as it is
      new CssMinimizerPlugin({ test: /\.bundle\.css$/ })
    ]
  },

});
