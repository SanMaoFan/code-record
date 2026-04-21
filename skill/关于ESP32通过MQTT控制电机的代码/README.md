```python
from machine import Pin, WDT
import network
from umqtt.simple import MQTTClient
import json
import time
import gc
import ubinascii
import machine
import socket
import select
import esp

# ==================== 基础配置 ====================
# WIFI名称与密码
WIFI_SSID = "这是假的WIFI"
WIFI_PWD = "609609hhh*"

# MQTT服务器信息（EMQ X）
# MQTT_BROKER = "192.168.31.63" # 本地
# MQTT_PORT = 1883 # 本地
MQTT_BROKER = "p466636c.ala.cn-hangzhou.emqxsl.cn"
MQTT_PORT = 8883
MQTT_USERNAME = "emqx_online_test_005a8023"
MQTT_PWD = "emqx123456"
MQTT_KEEPALIVE = 20  # MQTT心跳时间

# 重连与定时参数
RECONNECT_INTERVAL = 2      # 重连间隔
PING_INTERVAL = 10          # MQTT心跳检测间隔
PUBLISH_INTERVAL = 30       # 定时上报状态间隔
CHECK_MSG_INTERVAL = 0.05   # 消息监听间隔

# MQTT主题
PUBLISH_TOPIC = b"esp32-lock"    # 设备主动上报主题
SUBSCRIBE_TOPIC = b"zhuti_backend"  # 订阅服务器指令主题

# ==================== 硬件初始化 ====================
d2 = Pin(2, Pin.OUT)    # 板载LED
d2.value(1)            # 初始亮灯

d13 = Pin(13, Pin.OUT) # 门锁正转/开
d13.value(0)

d15 = Pin(15, Pin.OUT) # 门锁反转/关
d15.value(0)

wdt = WDT(timeout=30000)  # 30秒看门狗，防止程序卡死

# ===================== 全局变量 =====================
# 声明全局MQTT客户端与WIFI对象，任何函数都可调用
client = None   # 全局MQTT客户端（核心：随时可发消息）
wlan = None     # 全局WIFI对象

# ==================== WIFI信号强度检测 ====================
def get_wifi_rssi(wlan):
    """
    获取WIFI信号强度并返回等级
    返回：rssi数值, 信号质量文字
    """
    if not wlan.isconnected():
        return 0, "未连接"
    
    rssi = wlan.status('rssi')  # 获取信号强度
    
    # 信号等级判断
    if rssi >= -20:
        quality = "超好"
    elif rssi >= -50:
        quality = "极好"
    elif rssi >= -70:
        quality = "良好"
    elif rssi >= -80:
        quality = "一般"
    elif rssi >= -90:
        quality = "差"
    else:
        quality = "极差"
    return rssi, quality

# ==================== 弱信号保护（防重启） ====================
def check_wifi_quality(wlan):
    """
    弱信号时自动降低运行速度，减少WIFI功耗，防止电源不稳重启
    仅WIFI连接时生效，不影响重连逻辑
    """
    if not wlan.isconnected():
        return

    rssi, quality = get_wifi_rssi(wlan)

    # 信号极差 → 延时3秒，降低功耗
    if rssi < -80:
        mqtt_publish({"message": f"⚠️ WIFI信号极弱 ({rssi} dBm)，降低功耗防止重启"})
        time.sleep(3)
    # 信号偏弱 → 轻微延时
    elif rssi < -55:
        mqtt_publish({"message": f"📶 WIFI信号偏弱 ({rssi} dBm)"})
        time.sleep(1)

# ==================== 全局MQTT发送函数（核心功能） ====================
def mqtt_publish(msg, topic=PUBLISH_TOPIC):
    """
    全局通用发送消息函数
    任何地方、任何函数、任何时间都能调用
    支持：字符串、字典（自动转JSON）
    """
    global client
    try:
        # 先检查MQTT是否在线
        if client is None or not is_mqtt_alive(client):
            print("❌ MQTT未连接，发送失败")
            return False

        # 如果传入字典，自动转为JSON字符串
        if isinstance(msg, dict):
            msg = json.dumps(msg)

        # 发布消息
        client.publish(topic, msg.encode('utf-8'))
        print(f"✅ 全局发送成功：{msg}")
        return True

    except Exception as e:
        print(f"❌ 发送失败：{e}")
        client = None  # 发送异常，标记客户端失效
        return False

# ==================== WIFI初始化 ====================
def init_wlan():
    """初始化WIFI，关闭省电模式，提高稳定性"""
    global wlan
    wlan = network.WLAN(network.STA_IF)
    wlan.active(False)
    time.sleep(0.5)
    wlan.active(True)
    
    # 关闭WIFI省电，避免休眠断连
    wlan.config(pm=network.WLAN.PM_PERFORMANCE)
    esp.osdebug(None)  # 关闭调试日志
    return wlan

# ==================== WIFI真实连通性检测 ====================
def is_wifi_alive(wlan):
    """
    真正检测WIFI是否可用
    不仅看是否连接，还尝试连接网关
    """
    if not wlan.isconnected():
        return False
    try:
        gateway_ip = wlan.ifconfig()[2]
        addr = socket.getaddrinfo(gateway_ip, 80)[0][-1]
        s = socket.socket()
        s.settimeout(2)
        s.connect(addr)
        s.close()
        return True
    except:
        return False

# ==================== WIFI连接/重连 ====================
def connect_wifi(wlan):
    rssi, quality = get_wifi_rssi(wlan)
    if is_wifi_alive(wlan):
        mqtt_publish({"message": f"✅ WIFI已连接 | 信号强度：{rssi} dBm（{quality}）"})
        return True
    mqtt_publish({"message": f"⚠️ WIFI断开，开始重连...，信号强度：{rssi} dBm（{quality}）"})
    wlan.disconnect()
    wlan.connect(WIFI_SSID, WIFI_PWD)

    # 15秒超时重连
    timeout = 15
    while not wlan.isconnected() and timeout > 0:
        time.sleep(1)
        timeout -= 1
        wdt.feed()

    if is_wifi_alive(wlan):
        rssi, quality = get_wifi_rssi(wlan)
        mqtt_publish({"message": f"✅ WIFI重连成功 | 信号强度：{rssi} dBm（{quality}）"})
        return True
    else:
        mqtt_publish({"message": "❌ WIFI重连失败"})
        return False

# ==================== TCP底层心跳（快速检测断连），SSL 模式不使用 ====================
def set_tcp_keepalive(sock, keepalive_time=5, keepalive_intvl=1, keepalive_probes=3):
    try:
        sock.setsockopt(socket.SOL_SOCKET, socket.SO_KEEPALIVE, 1)
        sock.setsockopt(socket.IPPROTO_TCP, socket.TCP_KEEPIDLE, keepalive_time)
        sock.setsockopt(socket.IPPROTO_TCP, socket.TCP_KEEPINTVL, keepalive_intvl)
        sock.setsockopt(socket.IPPROTO_TCP, socket.TCP_KEEPCNT, keepalive_probes)
        print("✅ TCP keepalive已开启（5秒检测断连）")
    except Exception as e:
        print(f"⚠️ 无法设置TCP keepalive：{e}")

# ==================== 创建MQTT客户端 ====================
def create_mqtt_client():
    """创建并初始化MQTT客户端，订阅主题，发送上线消息"""
    global client
    client_id = b"esp32_device_" + ubinascii.hexlify(machine.unique_id())
    try:
        client = MQTTClient(
            client_id=client_id,
            server=MQTT_BROKER,
            port=MQTT_PORT,
            keepalive=MQTT_KEEPALIVE,
            user=MQTT_USERNAME,
            password=MQTT_PWD,
            ssl=True,  # 加密
            # ✅ 关键！必须加这个，否则连接失败报错5
            ssl_params={"server_hostname": MQTT_BROKER}
        )

# 使用了线上 EMQ X 服务就注释，SSL 模式不支持，如果使用本地则放开
#         if client and client.sock:
#             client.sock.setblocking(False)
#             client.sock.settimeout(3)
#             set_tcp_keepalive(client.sock, keepalive_time=5)
#             try:
#                 client.sock.recv(1024)
#             except:
#                 pass

        client.set_callback(on_message)
        client.connect(clean_session=True)
        client.subscribe(SUBSCRIBE_TOPIC)
        
        # 发送上线消息（使用全局发送函数）
        mqtt_publish({"msg": "门锁设备已上线"})
        print("✅ MQTT连接成功，已订阅主题：", SUBSCRIBE_TOPIC)
        return client

    except Exception as e:
        print(f"❌ MQTT创建失败：{e}")
        try:
            if client and client.sock:
                client.sock.close()
        except:
            pass
        client = None
        return None

# ==================== MQTT连接状态检测 ====================
def is_mqtt_alive(check_client=None):
    """检查MQTT是否真的在线，支持检查全局client或传入client"""
    global client
    target = check_client if check_client else client
    
    if target is None or target.sock is None:
        return False
    
    try:
        r, w, e = select.select([], [target.sock], [], 2)
        if not w:
            try:
                target.ping()
                return True
            except:
                return False
        target.ping()
        return True
    
    except Exception as e:
        err_code = e.args[0] if e.args else 0
        if err_code in (-1, 110):
            return True
        else:
            try:
                target.sock.close()
            except:
                pass
            return False

# ==================== MQTT消息回调（收到服务器指令） ====================
def on_message(topic, msg):
    """
    当服务器发消息到 zhuti_backend 主题时自动触发
    解析指令 → 控制门锁 → 回复状态
    """
    try:
        topic_str = topic.decode('utf-8')
        msg_str = msg.decode('utf-8')
        data = json.loads(msg_str)

        if "operation" in data:
            lock_state = data["operation"]
            
            # 执行开关锁
            if lock_state == 1:
                d13.value(1)
                d15.value(0)
            else:
                d13.value(0)
                d15.value(1)

            # ===== 全局发送：执行成功后立即回复服务器 =====
            mqtt_publish({
                "result": "执行成功",
                "lock": "开" if lock_state == 1 else "关"
            })

            print(f"📩 收到[{topic_str}]消息：{msg_str} | 门锁状态：{'开' if lock_state==1 else '关'}")

    except json.JSONDecodeError:
        print(f"❌ 消息格式错误：非JSON")
    except Exception as e:
        print(f"❌ 消息处理异常：{e}")

# ==================== 主函数（整个程序入口） ====================
def main():
    global client, wlan
    wlan = init_wlan()

    # 计时变量
    last_ping_time = time.time()
    last_publish_time = time.time()
    last_reconnect_time = 0
    reconnect_cool_down = 5  # 重连冷却，防止风暴

    # 初始连接WIFI
    connect_wifi(wlan)
    if is_wifi_alive(wlan):
        client = create_mqtt_client()
    mqtt_publish({"message": "初始化已完成"})
    # ==================== 死循环 ====================
    while True:
        wdt.feed()      # 喂狗
        gc.collect()    # 回收内存

        # 1. 检测WIFI
        if not is_wifi_alive(wlan):
            if connect_wifi(wlan):
                client = None  # WIFI重连必须重建MQTT
            else:
                time.sleep(RECONNECT_INTERVAL)
                mqtt_publish({"message": "检测到 WIFI 失活"})
                continue

        # 弱信号保护
        check_wifi_quality(wlan)

        # 2. 检测MQTT
        if client is not None:
            if not is_mqtt_alive():
                if time.time() - last_reconnect_time < reconnect_cool_down:
                    time.sleep(1)
                    continue
                mqtt_publish({"message": "🔄 重建MQTT连接"})
                client = create_mqtt_client()
                last_reconnect_time = time.time()
                continue
        else:
            # 无client，尝试创建
            if time.time() - last_reconnect_time < reconnect_cool_down:
                time.sleep(1)
                continue
            client = create_mqtt_client()
            last_reconnect_time = time.time()
            continue

        # 3. 定时上报设备状态
        if time.time() - last_publish_time > PUBLISH_INTERVAL:
            rssi, quality = get_wifi_rssi(wlan)
            mqtt_publish({
                "WIFI": f"{rssi} dBm（{quality}）",
                "status": "online",
                "timestamp": round(time.time(), 2),
                "lock_state": '开' if d13.value() == 1 else '关'
            })
            last_publish_time = time.time()

        # 4. 监听MQTT消息（不丢消息）
        try:
            
#             SSL 模式下不支持，如果本地调试则放开
#             if client.sock:
#                 client.sock.settimeout(0.05)
            client.wait_msg()

            # 清空缓冲区
            try:
                client.sock.recv(1024, socket.MSG_DONTWAIT)
            except OSError as e:
                if e.args[0] != 11:
                    pass

            # 定时心跳
            if time.time() - last_ping_time > PING_INTERVAL:
                is_mqtt_alive()
                last_ping_time = time.time()

        except OSError as e:
            err_code = e.args[0] if e.args else 0
            if err_code in (110, 11):
                pass
            elif err_code in (104, 32):
                client = None
                last_reconnect_time = time.time()
        except:
            # SSL 下其他异常一律忽略（防止崩溃）
            pass

# ==================== 程序启动 ====================
if __name__ == "__main__":
    main()
```