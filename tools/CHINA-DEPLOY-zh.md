# touchigh.com（中国站）部署说明

touchigh.com 使用专门为中国生成的版本（"china 分支"），**不要**直接复制 main 分支。
china 分支在 touchigh.ai 每次更新后自动生成（约 1–2 分钟），里面已经处理好：

- 中文页面的 canonical 指向 touchigh.com（百度收录 touchigh.com）
- 不加载任何 Google 资源（无 Google 字体、无 Google Analytics）
- 统计使用百度统计（代码已内置，无需手动添加）
- 每个页面已自动加入你们的埋点代码（/assets/js/track.js 的引用）
- 备案号（粤ICP备2024295011号-4）会自动显示在每个页面底部
- sitemap.xml 只列出 touchigh.com 的网址
- 只属于中国站的改动（列在 main 的 `tools/china_edits.json` 里）

不要直接改 china 分支：下次自动生成时会被覆盖。

## 方法一：下载压缩包（最简单）

1. 下载：https://github.com/farseev/touchigh/archive/refs/heads/china.zip
2. 解压后会得到一个文件夹 `touchigh-china`。
3. 把这个文件夹**里面的所有文件和文件夹**上传到 touchigh.com 的网站根目录，**直接覆盖**旧文件。
   **不要先删除网站目录**：你们自己的文件（/assets/js/track.js 埋点、backend、console 等后台程序、SSL 证书）不在压缩包里，删除后会丢失。
4. 第一次按新方式上传后，请删除网站根目录里**旧的**这些文件（它们已不再使用）：
   `sitemap-ar.xml sitemap-de.xml sitemap-en.xml sitemap-es.xml sitemap-fil.xml sitemap-fr.xml sitemap-hi.xml sitemap-id.xml sitemap-ja.xml sitemap-ko.xml sitemap-ms.xml sitemap-pt.xml sitemap-ru.xml sitemap-th.xml sitemap-vi.xml sitemap-zh-hant.xml`
   （保留 `sitemap.xml` 和 `sitemap-zh-hans.xml`。）
5. 不需要修改任何文件，也不需要再做 touchigh.ai → touchigh.com 的替换（已经处理好了，再替换会出错）。

## 方法二：用 git（适合定时自动更新）

先把 china 分支下载到一个**单独的目录**（不是网站目录），再复制到网站目录（只覆盖、不删除）：

    # 第一次
    git clone -b china --depth 1 https://github.com/farseev/touchigh.git /opt/touchigh-china
    # 每次更新
    cd /opt/touchigh-china && git fetch --depth 1 origin china && git reset --hard origin/china
    rsync -a --exclude .git /opt/touchigh-china/ /var/www/touchigh.com/

可以用 crontab 每小时执行一次"每次更新"的两条命令，网站就会自动和 touchigh.ai 保持同步。
注意 rsync **不要加 --delete**，否则会删掉你们自己的文件。

## 服务器设置

如果服务器已经配置好并且网站能正常访问，这一节不用改。

- 这是纯静态网站。访问 `/blog/xxx/` 时要自动打开 `/blog/xxx/index.html`（nginx、宝塔、阿里云/腾讯云 OSS 静态网站默认都支持）。
- 必须启用 HTTPS。
- 把 `www.touchigh.com` 和 `http://` 都 301 跳转到 `https://touchigh.com`。
- 文件编码为 UTF-8。

nginx 示例：

    server {
        listen 80;
        server_name touchigh.com www.touchigh.com;
        return 301 https://touchigh.com$request_uri;
    }
    server {
        listen 443 ssl http2;
        server_name www.touchigh.com;
        # ssl_certificate ...; ssl_certificate_key ...;
        return 301 https://touchigh.com$request_uri;
    }
    server {
        listen 443 ssl http2;
        server_name touchigh.com;
        # ssl_certificate ...; ssl_certificate_key ...;
        root /var/www/touchigh.com;
        index index.html;
        charset utf-8;
        location / { try_files $uri $uri/ $uri/index.html =404; }
        # 预约表单的接收程序，装好后再加，见 BOOKING-API-zh.md
        # location = /api/booking { proxy_pass http://127.0.0.1:5610; proxy_set_header X-Real-IP $remote_addr; }
        location ~* \.(jpg|jpeg|png|webp|svg|ico|woff2|css|js)$ { expires 7d; }
    }

## 上传后请检查

1. https://touchigh.com/ 能正常打开，页面底部有备案号。
2. https://touchigh.com/sitemap.xml 能打开，里面的网址都是 touchigh.com。
3. https://touchigh.com/blog/ 博客页面和图片都能正常显示。

有问题请联系 Aleks。
