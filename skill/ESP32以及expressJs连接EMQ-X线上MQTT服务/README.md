## 在 EMQ X 上部署免费服务

首先前往 [EMQ 官网](https://www.emqx.com/zh/try?tab=cloud)找到其 MQTT 云服务，其提供了免费额度，特别适合用于开发调试。

![选择免费的 EMQ MQTT 服务](../../static/img/ESP32以及expressJs连接EMQ-X线上MQTT服务/001.png)

登录之后，进入项目管理模块并新建项目。

![新建项目](../../static/img/ESP32以及expressJs连接EMQ-X线上MQTT服务/002.png)

新建项目后，进入该项目并进行 Broker 新建部署。

![新建部署](../../static/img/ESP32以及expressJs连接EMQ-X线上MQTT服务/003.png)

这里选择免费的Serverless，特别需要注意的是：**Serverless 仅支持 8883/8084 端口（TLS）。对于 1883/8083 端口（非 TLS），请考虑专有版。**

![选择免费服务](../../static/img/ESP32以及expressJs连接EMQ-X线上MQTT服务/004.png)

新建部署并在服务初始化好了后，进入其该服务，即可看到该服务的相关信息，特别需要注意的信息是 MQTT 连接信息，连接地址、MQTT over TLS/SSL 端口、WebSocket over TLS/SSL 端口都是供客户端连接的主要信息。

![服务信息](../../static/img/ESP32以及expressJs连接EMQ-X线上MQTT服务/005.png)

为了安全着想，最好是加入客户端的认证。

![新建客户端认证](../../static/img/ESP32以及expressJs连接EMQ-X线上MQTT服务/006.png)

## ExpressJs 如何连接 MQTT 云服务

首先是要安装 mqtt 依赖(本次安装的版本为 4.1.0)，，例如使用 pnpm 安装。

```js
pnpm add mqtt@4.1.0 -D
```

在 nodeJs 端，是采用 websocket 方式连接，其连接的主要代码如下：

```js
// 引入 mqtt 工具
const mqtt = require("mqtt")

// 实例化 mqtt
new mqtt.connect(wss://MQTT 云服务连接地址, {
  clientId: 任你定义的客户端ID，能避免与其他客户端ID重复即可,
  path: "/mqtt", // 固定的地址
  connectTimeout: 5000, // 连接超时时间（5秒），超时直接触发错误
  keepalive: 60, // MQTT心跳时间
  port: 8084, // 这里 8084 端口是 MQTT 云服务规定的
  clean: true, // 清除旧会话
  username: MQTT 云服务定义的用户名,
  password: MQTT 云服务定义的密码,
});
```

在以上代码中，其 wss:// 地址前缀是固定的，因为在新建免费的代理时，其提示 **Serverless 仅支持 8883/8084 端口（TLS）。**所以不能写为 ws 前缀，而是更安全的 wss 前缀，而后面所加上的地址就是 MQTT 连接信息的连接地址，复制粘贴即可。

![MQTT 连接地址](../../static/img/ESP32以及expressJs连接EMQ-X线上MQTT服务/007.png)

path 参数是固定的 /mqtt 字符串，这个是由 EMQ 官方文档所提供的，疑惑的话请前往该地址查看：https://docs.emqx.com/zh/cloud/latest/connect_to_deployments/nodejs_sdk.html#%E9%80%9A%E8%BF%87-websocket-%E7%AB%AF%E5%8F%A3%E8%BF%9E%E6%8E%A5

## ESP32 如何连接 MQTT 云服务

首先，ESP32 想要连接 MQTT 之前是需要连接 WIFI 的，这里默认已经连接好了 WIFI，直接上 MQTT 连接代码。

```python
# 引入 mqtt
from umqtt.simple import MQTTClient

# 创建 mqtt 实例
client = MQTTClient(
    client_id=任你定义的客户端ID，能避免与其他客户端ID重复即可,
    server=MQTT 连接信息的连接地址，不用加上前缀，复制粘贴即可,
    port=8883, # 固定 8883 端口
    keepalive=20, # MQTT心跳时间
    user=MQTT 云服务定义的用户名,
    password=MQTT 云服务定义的密码,
    ssl=True,  # 加密
    # ✅ 关键！必须加这个，否则连接失败报错5
    ssl_params={"server_hostname": MQTT 连接信息的连接地址，不用加上前缀，复制粘贴即可}
)
```


当 nodeJs 端以及 ESP32 端都成功连接上 MQTT 代理服务时，可在部署的服务中监控到客户端的连接信息。

![MQTT 连接数](../../static/img/ESP32以及expressJs连接EMQ-X线上MQTT服务/008.png)
