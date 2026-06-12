在开发中，常常会使用 JSON.parse 转换字符串描述的对象内容(例如："{}")，但如果要转化的内容中，包含非常长的数字，将其转化成为数字类型时，可能会缺失精度：

```js
const jsonStr = `
 {
   "bigNum": 782937917293749712937471293749271937491273947123771238
 }
`;

const obj = JSON.parse(jsonStr);
// 打印出内容会发现缺失了精度
console.log(obj);
```

![数据缺失精度](/static/img/JSON转化中的精度问题/001.png)

这样的效果展示在页面中肯定是不美观的，用户根本不懂是什么意思，直接传递给后端也会造成 bug，解决方案要么是保留成字符串，要么靠 BigInt 形式呈现。

这里使用 JSON.parse 方法中的第二个参数，便可以对其类型转换进行干预，其相关含义需要看看 [MDN 对于该参数](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Reference/Global_Objects/JSON/parse#%E5%8F%82%E6%95%B0) 是怎么说明的。

```js
const jsonStr = `
 {
   "bigNum": 782937917293749712937471293749271937491273947123771238
 }
`;

const obj = JSON.parse(jsonStr, (key, val, context) => {
  console.log("键:", key, "--- 值:", val, "--- context:", context);
});
```

![打印出来的键值内容](/static/img/JSON转化中的精度问题/002.png)

可以观察到，其 bigNum 键对应的值已经产生了精度缺失， context 对象中的 source 内容是原始内容，所以还是一串字符串，所以可以进行键的判断，从而进行内容转换的干预：

```js
const jsonStr = `
 {
   "bigNum": 782937917293749712937471293749271937491273947123771238
 }
`;

const obj = JSON.parse(jsonStr, (key, val, context) => {
  // 拦截大数字键
  if (key === "bigNum") {
    return context.source;
  }
  // 其他内容照常返回
  return val;
});

// 打印出内容正常
console.log(obj);
```

![内容正常](/static/img/JSON转化中的精度问题/003.png)

而如果需要数字类型，那么就采用 BigInt 来转化。

```js
const jsonStr = `
 {
   "bigNum": 782937917293749712937471293749271937491273947123771238
 }
`;

const obj = JSON.parse(jsonStr, (key, val, context) => {
  // 拦截大数字键
  if (key === "bigNum") {
    // 转化为 BigInt
    return BigInt(context.source);
  }
  // 其他内容照常返回
  return val;
});

// BigInt 类型末尾会有 n 标识
console.log("大数字形式: ", obj);
// BigInt 类型如果转化为字符串，会忽略 n
console.log("字符串形式: ", obj.bigNum + "");
```

![不同形式的展示](/static/img/JSON转化中的精度问题/004.png)
