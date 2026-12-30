# 官网预约表单的接收接口（/api/booking）

中文页面的「预约沟通」可以在本站直接弹出表单（`assets/js/lead-form.js`），填完由浏览器发到我们自己的接口。
touchigh.com 和 touchigh.ai 的中文页面（简体和繁体）都用它，其他语言的页面仍然用 Calendly。
网页打开后会先问一次接口在不在：接口有回应，预约就发给接口；没有回应，网页自己把预约直接发到企业微信群（`lead-form.js` 里的 `PUSH`）。
所以网站可以先上线，接口装好后自动改走接口，不用改开关。

直接发到群有三个缺点，所以接口还是要装：

- 推送地址在网页源码里，谁都能拿它往群里发消息（看不到群里的内容）。
- 企业微信不让网页读它的回应。网页只知道企业微信有回应，不知道是不是被拒收（例如一分钟超过 20 条、地址已经作废）。
- 预约只在群里，没有另外存一份。

为什么要自己接收：表单服务商和企业微信、飞书表格的写入地址都带密钥，写进网页源码，谁都能拿去乱填。
自己的接口把密钥留在服务器上，并且能明确告诉网页「收到了」，网页才能把「提交成功」记进统计。

## 接口要做什么

`GET https://touchigh.com/api/booking`：网页用它问接口在不在。能收预约时回 HTTP 200 和 `{"ok":true}`；还不能通知同事时（没有填群机器人地址）回 503 和 `{"ok":false}`。来源的规则和下面一样，不计入每小时的次数。

`POST https://touchigh.com/api/booking`：提交一次预约。

- 请求头 `Content-Type: text/plain;charset=UTF-8`，正文是 JSON。用 text/plain 是为了不触发浏览器的预检请求，和现有的 `/api/collect` 一样。
- 只接受来源（Origin）是 `https://touchigh.com` 和 `https://touchigh.ai`（各自带 `www.` 的也算）的请求。回应要带 `Access-Control-Allow-Origin: <来源>`，否则 touchigh.ai 的网页读不到结果。

| 字段 | 必填 | 说明 |
| --- | --- | --- |
| `id` | 是 | 这一次预约的编号。内容没改时重试不变，改过内容就换新编号。同一个编号只存一次，服务重启以后也一样 |
| `name` `phone` `company` `product` | 是 | 称呼、手机号、公司名称、主营产品 |
| `agree` | 是 | 必须是 `true`，表示客户勾选了同意。不是就拒绝。请连同提交时间一起存，作为同意的记录 |
| `way` `date` `slot` `wechat` `site` `market`（数组） `stage` | 否 | 沟通方式、日期、时段、微信号、网址、目标市场、海外社媒现状 |
| `place` `page` `lang` | 否 | 点的是哪个按钮、哪个页面、简体还是繁体 |
| `fax` | 否 | 网页上看不见的一格。有内容就是机器人：照常回 ok，但不存、不通知 |

回应：

- 存好了：HTTP 200，`{"ok":true}`。**一定要存好才回**，网页收到它才告诉客户「已收到」，并记一次「提交成功」。
- 其他情况：HTTP 4xx 或 5xx，`{"ok":false}`。网页会保留客户填的内容，请客户重试，或者改用腾讯问卷。

存好以后，用企业微信群机器人（现在叫「消息推送」）通知商务同事。通知失败不影响给客户的回应，但要记日志，并一直重发到群里收到为止，服务重启以后也要接着发。

- 群必须是企业微信的内部群，外部群加不了。群成员在群里点右上角「…」添加，会得到一个推送地址，把它填到服务器的 `WECOM_WEBHOOK`。
- 要让负责的同事手机上有 @ 提醒，把他们的手机号填到 `WECOM_MENTION`（逗号分开，或写 `@all`）。
- 一条消息最多 2048 字节，超出的部分会截掉，完整内容以存下来的记录为准。

## 安全和个人信息

- 存在中国大陆的服务器上，文件或数据库不能放在网站目录里，只给需要跟进的同事看。
- 日志里不写称呼、手机号和微信号。
- 接口用的群机器人地址只放在服务器上，不写进网页，也不提交到代码仓库。不要用网页里 `PUSH` 的那一个，要在群里新建一个。万一泄露，在群里删掉这个「消息推送」再新建一个。
- 客户填的内容当作不可信的文字处理。如果把预约显示在统计控制台等网页上，一定要转义，不能当 HTML 输出。
- 能看到预约的控制台和服务器要用强密码，每人一个账号。
- 同一个地址一小时最多 10 次；正文超过 8 KB 直接拒绝。
- 商务跟进结束后删除；客户要求提前删除时照办（隐私政策第 5 节的承诺）。要删两处：服务器上的记录，和企业微信群里的那条消息（也有称呼和手机号）。群里只放需要跟进的同事。

`tools/booking-receiver/server.mjs` 是按以上要求写的可运行示例（Node 18 以上，不用装依赖）。用别的语言写也可以，照着字段和回应来就行。

    mkdir -p /var/lib/touchigh && chown <运行接口的用户> /var/lib/touchigh && chmod 700 /var/lib/touchigh
    BOOKING_FILE=/var/lib/touchigh/bookings.jsonl WECOM_WEBHOOK='群机器人地址' node server.mjs

    # nginx
    location = /api/booking { proxy_pass http://127.0.0.1:5610; proxy_set_header X-Real-IP $remote_addr; }

文件写不了时，它会直接报错退出。没有填推送地址时，它启动时会提醒，预约照样存下来，填好地址重启后会补发到群里。
群里没收到的预约，日志里有一行 `NOT DELIVERED yet`，每 5 分钟重发一次。

## 怎么测试

`tools/booking-receiver/test.cjs` 用编的资料走完整条路：在浏览器里填表、提交、存下来、群里收到消息、统计记一次。
不会连到真实网站，群也是替身。main 上的表单、统计代码或接收程序有改动时，GitHub 会自动跑一遍（Actions 里的「Booking form test」）。

    npm install --no-save playwright-core && node tools/booking-receiver/test.cjs

想在自己电脑上填一次、看真实的企业微信群能不能收到：把推送地址存进一个文本文件，然后运行

    node tools/booking-receiver/try.mjs <存地址的文件>            # 打开 http://localhost:8123/ 填表
    node tools/booking-receiver/try.mjs <存地址的文件> --check    # 不用填表，直接发一条说明和一条编的预约

群里收到的消息都以「【测试】」开头。这个文件不要放进代码仓库，地址也不要写进代码、网页或评论。

## 接口装好以后

网页这边不用再改，两件事做完表单就会自己出现，先后都可以：

- 接口在运行。确认方法：`curl -i https://touchigh.com/api/booking -H 'Origin: https://touchigh.ai'` 应当回 200、`{"ok":true}` 和 `Access-Control-Allow-Origin: https://touchigh.ai`。
- touchigh.com 的服务器更新到新的 `china` 分支（见 `CHINA-DEPLOY-zh.md`）。

然后在 touchigh.com 和 touchigh.ai 的中文页面上各填一次真实预约，确认三件事：商务同事收到企业微信消息、记录存下来了、统计里有一次提交。

确认没问题以后，把 `lead-form.js` 里的 `PUSH` 改成空的（同时把 `?v=` 加 1），再到群里删掉网页用的那个「消息推送」。

有人乱发消息时：在群里删掉网页用的那个「消息推送」，乱发就停了。网页发现不了地址已经作废，所以要马上在 `PUSH` 里换成新的，或者改成空的（按钮就回到腾讯问卷），再更新网站。

提交在统计里怎么看：

- 自家统计：点击编号 `generate-lead-<按钮位置>`。
- 百度统计：每次提交会记成一次对 `/booking/sent/` 的浏览，每次点开预约会记成一次对 `/booking/opened/` 的浏览，按网址搜就能看到次数。这两个网址并不存在，只用来计数。同时也发了事件 `generate_lead`，但百度的事件报表从 2024-02-29 起只有付费版才有。

想先看表单的样子：在本机或预览站的网址后面加 `?booking=demo`，这时不会发送任何内容。
