## 场景

在做项目中，一般使用的数据库是 Mysql，但是如果用在博客项目里，如果用户搜索文章想要搜索“前端学习Vue”，那么 Mysql 默认是将一整个搜索词与数据库的数据一一比对，只有包含或者相等才会搜索出该篇文章，这导致相关内容的文章并不会被捕捉到，也可能搜索的结果乱七八糟，想要搜索的文章并不会排在最前，也可能搜索一次会响应很慢，导致用户等的不耐烦，但这是不对的，更适合的方式应该是将搜索词分片的搜索方式，这里可以使用 Elasticsearch 数据库来做该功能的内容存储。

## 简介

Elasticsearch 数据库，简称 ES 搜索引擎数据库，它是分布式搜索和分析引擎，它能存储和管理大量文本数据，提供快速、准确、灵活的全文检索功能，刚刚所说查询慢、一整个搜索词比对、结果排序不正常、乱七八糟的结果都可以避免，官网地址是：`https://www.elastic.co/cn/elasticsearch`，





参考文章：

- [什么是 Elasticsearch？都要学什么？傻子可懂，一个视频讲清楚](https://www.bilibili.com/video/BV1gkf1BtETY/?spm_id_from=333.1391.0.0&vd_source=a4fd270dc286fce4c6b62f03ed3a035d)
- [ElasticSearch篇——初始、认识、拿下ElasticSearch](https://blog.csdn.net/CNpeaceful/article/details/134894253)