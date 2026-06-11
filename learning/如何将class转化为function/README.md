这是一道面试题，讲述的内容是：如何将 class 写法转化为普通构造函数 function 写法。

```js
class Example {
  constructor(name) {
    this.name = name;
  }
  func() {
    console.log(this.name);
  }
}
```

首先，写出如下的答案，是最简单的方案：

```js
`use strict`;
function Example(name) {
  this.name = name;
}

Example.prototype.func = function () {
  console.log(this.name);
};
```

但是没有解决诸多问题，例如，class 为了消除函数的二义性，只能通过 new 实例化的方式调用，直接写成 Example() 是会报错的。现在开始逐步完善忽略的细节。

```js
// 严格模式不可缺
`use strict`;
function Example(name) {
  // 新增判断是否通过实例化方式调用
  if (undefined === new.target) {
    throw new TypeError(
      `Class constructor Example cannot be invoked without 'new'`,
    );
  }
  this.name = name;
}

Example.prototype.func = function () {
  console.log(this.name);
};
```

接着，需要注意的是，在 class Example 中，其 func 方法是不会被遍历出来的，而在构造函数 function Example 中，func 却是一个可被遍历属性，那么这里可以使用属性描述符来控制其属性。

```js
// 严格模式不可缺
`use strict`;
function Example(name) {
  // 新增判断是否通过实例化方式调用
  if (undefined === new.target) {
    throw new TypeError(
      `Class constructor Example cannot be invoked without 'new'`,
    );
  }
  this.name = name;
}

// 限制 func 属性不能被遍历
Object.defineProperty(Example.prototype, "func", {
  value: function () {
    console.log(this.name);
  },
  // 不可被遍历
  enumerable: false,
});

const e = new Example("example");
for (const i in e) {
  // 这里不会打印出 func 属性
  console.log(i);
}
```

最后一个问题，在 class 写法中，若使用 `new Example.prototype.func()` 方法调用 func 会报错，所以在构造函数中，也通过 new.target 来限制 func 的调用方式。

```js
// 严格模式不可缺
`use strict`;
function Example(name) {
  // 新增判断是否通过实例化方式调用
  if (undefined === new.target) {
    throw new TypeError(
      `Class constructor Example cannot be invoked without 'new'`,
    );
  }
  this.name = name;
}

Object.defineProperty(Example.prototype, "func", {
  value: function () {
    // 不能通过 new 实例化调用
    if (new.target) {
      throw new TypeError(`Example.prototype.func is not a constructor`);
      console.log(this.name);
    }
  },
  // 不可被遍历
  enumerable: false,
});

const e = new Example("example");
for (const i in e) {
  // 这里不会打印出 func 属性
  console.log(i);
}
```

总结，class 转化为普通构造器函数 function 的写法，需要注意的点是：

- 需要严格模式
- 函数需要使用 new 实例化方式才能调用
- 函数中的函数属性不能被遍历
- 函数中的函数属性不能被 new 实例化
