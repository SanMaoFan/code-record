使用 nvm 查看 nodejs 版本列表，经常使用命令`nvm ls available`来实现，但是当输入该命令后，可能出现以下场景：

![nvm显示版本空列表](/static/img/nvm使用nvm-ls-available显示空列表/001.png)

这时使用 `nvm install` 安装某个指定版本时，会提示 `Node.js vxx.xx.xx is not yet released or available.`。

![nvm安装版本失败](/static/img/nvm使用nvm-ls-available显示空列表/002.png)

但是前往官网查看版本列表时，却会发现该版本其实是存在的。

![node官网显示版本存在](/static/img/nvm使用nvm-ls-available显示空列表/003.png)

不必担心，只需要在命令行窗口中依次输入以下两行命令即可解决：

```js
nvm node_mirror https://npmmirror.com/mirrors/node/
nvm npm_mirror https://npmmirror.com/mirrors/npm/
```

最后再次查看 node 版本列表和下载指定 node 版本即可成功。

![node版本列表正常](/static/img/nvm使用nvm-ls-available显示空列表/004.png)

![下载版本正常](/static/img/nvm使用nvm-ls-available显示空列表/005.png)