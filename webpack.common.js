const path = require('path');
const webpack = require('webpack');
const HtmlWebpackPlugin  = require('html-webpack-plugin');
const CopyWebpackPlugin  = require('copy-webpack-plugin');
const MiniCssExtractPlugin = require("mini-css-extract-plugin");
const { version } = require('./package.json');

module.exports = {
  entry: {
    index: [ // will concatenate these files into a big bundle.js
      './src/paprika.js',
      './src/sudoc.js',
      './src/idref.js',
      './src/openalex.js',
      './src/orcidabes.js',
      './src/orcidapi.js',
      './src/data.js',
      './src/sudoqual.js',
      './src/utilities.js',
      './src/hal.js',
      './src/mySource.js',
      './src/dataidref.js'
    ],
  },
  output: { // the big bundle.js is defined here and will be created in dist/ folder
    filename: '[fullhash].[name].bundle.js',
    path: path.resolve(__dirname, 'dist'),
    clean: true
  },
  externals: {
    // not used yet, because jquery is not yet loaded thanks to "import" strategy
    // jquery: 'jQuery'
  },
  module: {
    rules: [
      {
        test: /\.js$/,
        exclude: /node_modules/,
        use: {
          loader: 'babel-loader',
        }
      },
      // it will catch the [import './css/style.css'] from paprika.js
      // and will create a standalone CSS bundle output file, as the .js bundle files
      // fonts imported by the CSS (@fontsource, material-icons)
      {
        test: /\.(woff2?|ttf|eot)$/,
        type: 'asset/resource',
        generator: { filename: 'fonts/[name][ext]' }
      },
      {
        test: /\.css$/,
        use: [
          MiniCssExtractPlugin.loader,
          "css-loader"
        ]
      }
    ]
  },
  plugins: [
    new MiniCssExtractPlugin({
      filename: "[fullhash].[name].bundle.css",
      chunkFilename: "[fullhash].[id].bundle.css"
    }),
    new HtmlWebpackPlugin({
      template: './src/index.html',
      templateParameters: { version }
    }),
    new webpack.BannerPlugin(`paprika ${version}`),
    new CopyWebpackPlugin({ patterns: [
      // the same here, it could be replaced by "import" directly into the code
      { from: './src/images/', to: './images/' },
      // the external libs are, for the moment, loaded using a static URL into index.html
      // a better way to load it would be to also use "import" strategy
      { from: './node_modules/jquery/dist/jquery.min.js', to: './node_modules/jquery/dist/jquery.min.js' },
      { from: './node_modules/jquery-ui-dist/images/', to: './node_modules/jquery-ui-dist/images/' },
      { from: './node_modules/jquery-ui-dist/jquery-ui.min.css', to: './node_modules/jquery-ui-dist/jquery-ui.min.css' },
      { from: './node_modules/jquery-ui-dist/jquery-ui.min.js', to: './node_modules/jquery-ui-dist/jquery-ui.min.js' },
      { from: './node_modules/jquery-toast-plugin/dist/jquery.toast.min.css', to: './node_modules/jquery-toast-plugin/dist/jquery.toast.min.css' },
      { from: './node_modules/jquery-toast-plugin/dist/jquery.toast.min.js', to: './node_modules/jquery-toast-plugin/dist/jquery.toast.min.js' },
      { from: './src/lib/jquery-timing-20130929/jquery-timing.min.js', to: './lib/jquery-timing-20130929/jquery-timing.min.js' },
      { from: './src/lib/jquery-connections-gh-pages/jquery.connections.js', to: './lib/jquery-connections-gh-pages/jquery.connections.js' },
      { from: './src/lib/idref-subModal/', to: './lib/idref-subModal/' },
      { from: './src/lib/idref-formulaire/', to: './lib/idref-formulaire/' },
      { from: './src/reference_classes_ra.js', to: './lib/' },
      { from: './src/reference_classes_rc.js', to: './lib/' }
    ]}),
  ]
};
