当要运行 reactNative 项目时，其C盘的空间不够用，已经爆红了，所以尝试 DiskGenius 工具来进行C盘扩容，可是偏偏显示:

![硬盘显示加密](/static/img/DiskGenius扩容硬盘时，硬盘显示加密并不可操作/001.png)

C盘与D盘都显示 BitLocker Eow 加密，本人系统为 win11。

![window系统](/static/img/DiskGenius扩容硬盘时，硬盘显示加密并不可操作/002.png)

这导致扩容选项是灰色的，并且 DiskGenius 其 `BitLocker 管理` 中的解锁也是灰色的。

但是在搜索”设备加密设置”时，其未显示 BitLocker 有上锁磁盘。

![BitLocker未上锁](/static/img/DiskGenius扩容硬盘时，硬盘显示加密并不可操作/003.png)

参考他人文章：[Win10/11 系统磁盘被 BitLocker 加密，无法解密](https://itxiaozhang.com/win10-11-bitlocker-disk-cannot-decrypt/#:~:text=%E5%9C%A8%20Windows%2010%2F11%20%E7%B3%BB%E7%BB%9F%E4%B8%AD%EF%BC%8C%E7%A3%81%E7%9B%98%E5%90%AF%E7%94%A8%20BitLocker%20%E5%90%8E%E5%BC%82%E5%B8%B8%EF%BC%9A%20%E6%AD%A4%E6%97%B6%E6%97%A0%E6%B3%95%E7%BB%A7%E7%BB%AD%E5%8A%A0%E5%AF%86%EF%BC%8C%E4%B9%9F%E6%97%A0%E6%B3%95%E8%A7%A3%E5%AF%86%E3%80%82%20BitLocker,%E5%9C%A8%E5%8A%A0%E5%AF%86%E8%BF%87%E7%A8%8B%E4%B8%AD%E4%B8%AD%E6%96%AD%EF%BC%8C%E5%AF%BC%E8%87%B4%E9%A9%B1%E5%8A%A8%E5%99%A8%E5%81%9C%E7%95%99%E5%9C%A8%E3%80%8CEncryption%20Paused%E3%80%8D%E7%8A%B6%E6%80%81%E3%80%82%20%E7%94%B1%E4%BA%8E%E5%8A%A0%E5%AF%86%E6%9C%AA%E5%AE%8C%E6%88%90%EF%BC%8C%E7%B3%BB%E7%BB%9F%E7%95%8C%E9%9D%A2%E7%BC%BA%E5%B0%91%E6%93%8D%E4%BD%9C%E9%80%89%E9%A1%B9%EF%BC%8C%E7%94%A8%E6%88%B7%E9%99%B7%E5%85%A5%E6%97%A0%E6%B3%95%E5%8A%A0%E5%AF%86%E5%AE%8C%E6%88%90%E4%B9%9F%E6%97%A0%E6%B3%95%E8%A7%A3%E5%AF%86%E7%9A%84%E7%8A%B6%E6%80%81%E3%80%82%20%E6%90%9C%E7%B4%A2%E3%80%8Ccmd%E3%80%8D%E2%86%92%20%E5%8F%B3%E9%94%AE%20%E2%86%92%E3%80%8C%E4%BB%A5%E7%AE%A1%E7%90%86%E5%91%98%E8%BA%AB%E4%BB%BD%E8%BF%90%E8%A1%8C%E3%80%8D%E3%80%82%20%E7%A1%AE%E8%AE%A4%E3%80%8CEncryption%20Paused%E3%80%8D%E3%80%82)

使用其中的命令来查看解密进度即可，最后回到 DiskGenius 会看到磁盘不再显示加密状态了。

![硬盘不再显示加密](/static/img/DiskGenius扩容硬盘时，硬盘显示加密并不可操作/004.png)


