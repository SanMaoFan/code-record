## 场景

在 NodeJs v.22.23.0 中，引入 node:sqlite 创建公共模块并全局使用时，会经常提示 `Error: statement has been finalized`，具体使用如下：

```js
// db.js
import fs from 'node:fs'
import path from 'node:path'
import sqlite from 'node:sqlite'

// 设置数据库文件路径
const dbPath = path.join(__dirname, './', 'message.db')

// 连接 sqlite 数据库
const db = new sqlite.DatabaseSync(dbPath)

// 创建信息表
db.exec(`
    CREATE TABLE IF NOT EXISTS  message(
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT,
        content TEXT
    )
`)

// 导出预设好的操作语句
export const OPERATIN_SQL = {
  message_add: db.prepare(`
    INSERT INTO message (
      title,
      content
     ) VALUES (
      :title,
      :content
    `),
}
```

```js
// main.js
import { OPERATIN_SQL } from './db.js'

// 执行插入数据库操作
function insertData(title, content){
    OPERATIN_SQL.message_add.run({
        title，
        content
    })
}

insertData('标题1', '内容1')
```

像是以上这样的写法，一开始还算正常，但是用多几次就在报错。

## 原因

通过查询资料后得知，这个做法是 node:sqlite 一个很典型的坑，原因是因为它靠 GC（垃圾回收）来释放 statement，而不是让用户来显示释放，node:sqlite 的 `StatementSync` 没有公开的 `finalize()` 方法 ，它靠 V8 的 finalizer（GC 时自动触发`sqlite3_finalize` ）来释放，`statement has been finalized` 相当于底层的`sqlite3_stmt` 已经被 `finalize` 掉了，但是在 main.js 文件中又去使用其 run()，这就触发了报错并停止代码执行。

我的代码是全局引用的，非常容易引发这个错误，这个问题在于：`StatementSync` 的生命周期绑定在 JS 对象的可达性上。跨模块传递 + 某些情况（全局对象被覆盖、模块热更新、`db` 引用链断开、GC 时机）会让 statement 对象在不经意间失去强引用，于是 GC 回收 → finalize → 再调用就报错。它不像 `better-sqlite3` 那样有显式的 `stmt.finalize()` ，用户能精确控制何时释放。

## 解决方案

### 在函数内 prepare，用完就丢弃，不跨模块持有 statement

```js
// db.js
import fs from 'node:fs'
import path from 'node:path'
import sqlite from 'node:sqlite'

// 设置数据库文件路径
const dbPath = path.join(__dirname, './', 'message.db')

// 连接 sqlite 数据库
const db = new sqlite.DatabaseSync(dbPath)

// 创建信息表
db.exec(`
    CREATE TABLE IF NOT EXISTS  message(
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT,
        content TEXT
    )
`)

// 导出操作函数
export function insertData(title, content) {
  // 每次调用都新建 statement，同步用完立刻释放，不长期持有
  return db
    .prepare(
      `INSERT INTO message (title, content) VALUES (
  :title,
  :content
  )`,
    )
    .run({
      title,
      content,
    })
}
```

```js
// main.js
import { insertData } from './db.js'

insertData('标题1', '内容1')
```

### 调用处内联

```js
// db.js
import fs from 'node:fs'
import path from 'node:path'
import sqlite from 'node:sqlite'

// 设置数据库文件路径
const dbPath = path.join(__dirname, './', 'message.db')

// 连接 sqlite 数据库，并导出 db 变量
export const db = new sqlite.DatabaseSync(dbPath)

// 创建信息表
db.exec(`
    CREATE TABLE IF NOT EXISTS  message(
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT,
        content TEXT
    )
`)
```

```js
// main.js
import { db } from './db.js'
// 直接调用
db.prepare('INSERT INTO message(title, content) VALUES (?, ?)').run(
  '标题',
  '内容',
)
```

`node:sqlite` 是 同步 API，`prepare().run()` 这种链式调用在同一 tick 内完成，不会因 GC 出问题。

### 如果还是期望用公共的预设语句，那么推荐使用 better-sqlite3 工具

```js
// db.js
import Database from 'better-sqlite3'
// 设置数据库文件路径
const dbPath = path.join(__dirname, './', 'message.db')
const db = new Database(dbPath)
export const stmt = db.prepare(
  `INSERT INTO message (title, content) VALUES (?, ?)`,
) // 可安全长期复用
// 显式控制释放：stmt.finalize(); db.close();
```

```js
// main.js
import { stmt } from './db.js'

stmt.run('标题', '内容')
```

`better-sqlite3` 有显式的 `finalize()` ，GC 不会意外回收 statement，跨模块复用它更稳定。
