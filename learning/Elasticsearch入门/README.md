## 场景

在做项目中，一般使用的数据库是 Mysql，但是如果用在博客项目里，如果用户搜索文章想要搜索“前端学习Vue”，那么 Mysql 默认是将一整个搜索词与数据库的数据一一比对，只有包含或者相等才会搜索出该篇文章，这导致相关内容的文章并不会被捕捉到，也可能搜索的结果乱七八糟，想要搜索的文章并不会排在最前，也可能搜索一次会响应很慢，导致用户等的不耐烦，但这是不对的，更适合的方式应该是将搜索词分片的搜索方式，这里可以使用 Elasticsearch 数据库来做该功能的内容存储。

## 简介

Elasticsearch 数据库，简称 ES 搜索引擎数据库，它是分布式搜索和分析引擎，它自身带有 RESTful API，它能存储和管理大量文本数据，提供快速、准确、灵活的全文检索功能，刚刚所说查询慢、一整个搜索词比对、结果排序不正常、乱七八糟的结果都可以避免，官网地址是：`https://www.elastic.co/cn/elasticsearch`，每一次的 elasticsearch 版本的不同可能有不同的启动和访问方式，本次使用的版本为： `8.17.1`，下载文件后进行解压，在该解压文件目录中的 bin 目录中有一个 `elasticsearch.bat` 文件，这是服务启动文件，启动后默认端口为 `9200`，在浏览器地址栏中输入 `localhost:9200` 是可以直接访问的，但是直接运行 `elasticsearch.bat` 文件，默认是开启安全认证的，也就是使用 http 方式访问时，需要带上账号密码，例如使用 curl 访问时的完整地址为：

```bash
curl -u elastic:your_password http://localhost:9200/_cat/indices
```

若不想要使用带账号密码的方式访问，需要到 config 目录中找到 `elasticsearch.yml` 文件，接着将 `xpack.security.enabled` 属性设置为 `false` 并重新启动 `elasticsearch.bat` 服务即可，最后在浏览器输入 localhost:9200 便可以获取到数据。

![elasticsearch 服务的第一次数据获取](../../static/img/elasticsearch入门/001.png)

接下来下载 kibana 可视化工具进行数据分析，该工具一样在 elasticsearch 官网即可下载，需要注意的是，该工具版本需要与 elasticsearch 版本一致，例如当前 elasticsearch 版本为 8.17.1，那么 kibana 也需要版本为 8.17.1，这是下载地址：*https://artifacts.elastic.co/downloads/kibana/kibana-8.17.1-windows-x86_64.zip*，不然启动后提示不支持已启动的 elasticsearch 服务；下载文件后解压并进入 bin 目录中找到 `kibana.bat` 启动服务即可，服务启动完毕后，进入浏览器，在地址栏输入 `localhost:5601` 即可看到可视化工具页面，在页面左上角点击导航并在下方打开开发者工具，便可以进入控制台。

![找到 kibana 控制台](../../static/img/elasticsearch入门/002.png)


在 kibana 控制台中，可以直接输入查询语句进行 elasticsearch 数据库的查询，并且还能进行 elasticsearch 的创建操作，在控制台中输入：

```bash
PUT /article  
{
  "mappings": {
    "properties": {
      "title": { "type": "text", "analyzer": "standard" },
      "content": { "type": "text" },
      "tags": { "type": "keyword" },
      "viewCount":{ "type": "long" },
      "isPublished": { "type": "boolean" },
      "createTime": { "type": "date" }
    }
  }
}
```

上述代码是创建索引，相当于 Mysql 创建表的操作，主要是 定义 mappings 映射，映射类似 Mysql 的表结构，而在每个字段中的 type 属性，表示的是以下意思：

- text: 需要分词的文本字段，适合做全文检索。
- keyword: 适合存标签、状态等需要精确匹配的内容，不会分词。
- long: 存数字。
- boolean: 存 true 或 false。
- date: 存日期。

最后在 kibana 中执行上述代码，便可以创建一个叫 article 的索引。


![创建索引](../../static/img/elasticsearch入门/003.png)


接着便是插入文档:

```bash
POST /article/_doc/1
{
    "title": "Elasticsearch 入门教程",
    "content": "学习ES入门内容",
    "cover": "封面图地址",
    "tags": ["ES","搜索"],
    "viewCount": 1000,
    "isPublished": true,
    "createTime": "2026-11-29"
}
```

以上代码中，有 cover 字段是在创建索引时并没有设置的，它不用像 Mysql 那样提前定义好所有字段，可以随时加入新字段，还需要注意的是，ES 文档是使用 json 格式存储的。

![添加文档](../../static/img/elasticsearch入门/004.png)


接下来是查询文档:

```bash
GET /article/_search
{
    "query":{
        "match":{ 
            "title":"elasticsearch教程" 
        }
    }
}
```

查询出的结果能看到刚刚所加入的文档已经被搜索出来，并且不是一定要完全一样的名称才会被检索，这是因为 ES 会自动将 title 字段的内容切分开，这样便会查询关键字去匹配内容。

![搜索文档](../../static/img/elasticsearch入门/005.png)


上述的创建、插入、搜索查询的语句，实际上使用的是 ES 的 DSL(Domain Specific Language领域特定语言) 语句，这是学 ES 前应先学好的内容，像是刚刚的查询，实际上还有其他常见的查询类型写法：

- match: 全文检索，会对搜索词分词之后再匹配，例如查询“前端教程”，ES 可以将搜索内容切割成两个搜索词：“前端”“教程”，若数据库中有“前端的HTML教程”、“前端的CSS教程”，这些文档都会被查询到，查询写法为：

```bash
{
    "query":{
        "match":{ 
            "title":"前端教程"
        }
    }
}
```

- term: 精确匹配，不分词，适合查id、状态等数据，例如查询 id = 1，则是查询到 ES 数据库中 id 为 1 的文档，查询写法为：

```bash
{
    "query":{
        "term":{ 
            "id":"1"
        }
    }
}
```

- bool: 可组合多个条件，用 must(必须满足)、should(最好满足)、mustnot(必须 不满足)灵活控制，这是比较复杂的写法，例如要查询已发布的“前端教程”文档，那么写法可以为：

```bash
{
    "query":{
        "bool":
        {
            "must":[{"match":{"title": "教程"}}],
            "must_not":[{ "term": {"isPublished": false}}],
            "should":[{ "term": {"tags": "前端"}}]
        } 
    }
}
```

- range: 用来做范围查询，比如查某个时间段内的数据。写法为：

```bash
{
    "query":{
        "range":{"createTime":{"gte": "2026-11-01","lte":"2026-11-30"}}
    }
}
```


ES 之所以搜的快又准，关键是其使用了**倒排索引**来存储数据，在 ES 数据库存储内容时，其会将内容进行分词，也就是将一整段内容进行词语切分，接着构建切分的单词到文档 id 的映射关系(实际还包含出现次数和出现位置)，当用户搜索内容时，ES 也先将搜索词进行分词，接着根据映射关系找到对应的文档内容，这避免了 Mysql 那种遍历数据库的操作，节省了不少时间和性能。

那么 ES 怎么知道该分哪些词？这里涉及分词器，分词器负责把一段文本拆成一个个词，ES 内部集成了标准分词器，标准分词器基于 Unicode 文本分割算法，会按空格和标点符号等来切分文本，可这个规则只适用于英文，对于中文只能是一个字一个字的拆，效果很差；如果要做中文搜索，应该安装 IK 分词器，这是专门为中文设计的，能够智能识别中文词汇的边界，把句子拆分成有意义的词语，而 IK 提供了两种分词模式：

- ik_smart: 智能分词，尽量把词分的少一点，建议在搜索时使用此模式提高搜索精度

- ik_max_word: 最大化分词，能拆的都拆，最细会拆到一个字，一般建议**索引**的使用使用此模式进行多分词。

ES 还支持搜索关键词高亮模式，在查询时加入 `"highlight":{"fields":{"title":{}}}` 便可以在返回内容里看到 ES 提示的高亮内容：

![高亮内容](../../static/img/elasticsearch入门/006.png)

剩下的就要前端设置 <em> 标签的样式了。

接下来关于文档排序问题，ES 数据库查询出来的内容，怎么知道哪篇文章需要放在前头呢？实际上在 ES 查询出来的数据里，在 hits > hits > _score 便是关于文档内容相关性评分，越高分排的越前。

![相关性评分](../../static/img/elasticsearch入门/007.png)

ES 数据库中关于评分的算法是使用了 BM25 算法，这与下列内容相关：

- 词频: 关键词在文档中出现的次数越多，分数越高。
- 稀有度: 如果 1 个词只在少数文档里出现，分数更高。
- 文档长度: 同样出现1次关键词，在短文档里占比更大，分数更高。



参考文章：

- [什么是 Elasticsearch？都要学什么？傻子可懂，一个视频讲清楚](https://www.bilibili.com/video/BV1gkf1BtETY/?spm_id_from=333.1391.0.0&vd_source=a4fd270dc286fce4c6b62f03ed3a035d)