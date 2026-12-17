## 场景

在以前项目开发时，有时需要在线预览用户上传的 PDF、doc、Excel 等文档，这需要找到不同文档对应的插件并进行封装；又像是在新电脑里没有刚好的文档编辑器，可能需要去线上找到对应的在线预览网站，然后将文件传输上去预览，但是这种方案不稳妥，毕竟文档可能上传到了别人的服务器，成了别人的存储内容；但现在找到了一个工具，它可以一次性展示 275+ 种文件，避免了项目对于不同文档类型需要一对一的工具依赖安装问题，还可以自己开发成网站，自己本地预览从而保护隐私，这个工具的 github 地址为：https://github.com/flyfish-dev/file-viewer


## vue3 使用

先安装依赖：

```cmd
npm i @file-viewer/vue3-full
```

main.js 文件设置：

```js
import { createApp } from 'vue'
import App from './App.vue'
import FileViewer from '@file-viewer/vue3-full'

createApp(App).use(FileViewer).mount('#app')
```

组件中使用：

```js
<file-viewer url="/src/assets/001.docx" /> 
```

效果如下：

![docx 文件预览](../../static/img/一个组件拿到275+种文件预览能力/001.png)

在右上角可进行文档预览操作，但这还只是简单的 docx 文件，如果换成 CAD 文件也不在话下。

```js
<file-viewer url="/src/assets/001.dwf" style="height: 700px" />
```

预览界面比 docx 有了更多的可操作项：

![dwf 文件预览](../../static/img/一个组件拿到275+种文件预览能力/002.png)

这还仅仅是该工具的冰山一角，还有更多文件等待挖掘，以后前端不用再为了每一样文档去找适配工具，这省了很多时间。

## vue2 使用

先安装依赖：

```cmd
npm i @file-viewer/vue2.7-full
# Vue 2.6 项目使用 @file-viewer/vue2.6-full
```

main.js 文件设置：

```js
import Vue from 'vue'
import FileViewer from '@file-viewer/vue2.7-full'

Vue.use(FileViewer)
```

组件中使用：

```js
<file-viewer url="/src/assets/001.pdf" />
```

## React 使用

先安装依赖：

```cmd
npm i @file-viewer/react-full
```

组件中使用：

```js
import FileViewer from '@file-viewer/react-full'

export function Preview() {
  return <FileViewer url="/files/report.pdf" style={{ height: 720 }} />
}
```



参考文章:
- [File Viewer](https://github.com/flyfish-dev/file-viewer/blob/main/README.zh-CN.md)