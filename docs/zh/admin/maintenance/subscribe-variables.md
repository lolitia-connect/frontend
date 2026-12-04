# 模板变量参考

## 节点对象 (Proxy) 字段

### 基础字段
- `Name` - 节点名称
- `Server` - 服务器地址
- `Port` - 服务器端口
- `Type` - 协议类型
- `Tags` - 标签数组
- `Sort` - 排序序号

### 安全选项
- `Security` - 安全协议
- `SNI` - TLS 服务器名称
- `AllowInsecure` - 是否允许不安全连接
- `Fingerprint` - 客户端指纹
- `RealityServerAddr` - Reality 服务器地址
- `RealityPublicKey` - Reality 公钥
- `RealityShortId` - Reality 短ID

### 传输选项
- `Transport` - 传输协议,如 ws、http、grpc
- `Host` - WebSocket/HTTP 的 Host
- `Path` - HTTP/HTTPS 路径
- `ServiceName` - gRPC 服务名

### 协议特定字段

#### Shadowsocks
- `Method` - 加密方法
- `Cipher` - 加密算法
- `ServerKey` - 服务器密钥

#### Vmess/Vless
- `UUID` - 用户ID
- `Flow` - 流控模式
- `Encryption` - 加密方式

#### Trojan
- `Password` - 密码

#### Hysteria2
- `UpMbps` - 上行带宽
- `DownMbps` - 下行带宽
- `ObfsPassword` - 混淆密码

#### TUIC
- `CongestionController` - 拥塞控制算法
- `UDPRelayMode` - UDP 中继模式

## 用户信息 (UserInfo) 字段

- `Password` - 原始用户订阅凭据。生成到 `.Proxies` 的代理对象中另有 `.Password`，它是协议可直接使用的凭据；Nowhere 的值会转换成 NW3 共享密钥。
- `ExpiredAt` - 过期时间
- `Download` - 已下载流量
- `Upload` - 已上传流量
- `Traffic` - 总流量
- `SubscribeURL` - 订阅链接

## 订阅资源

每个客户端应用都可以在客户端表单的“资源引用”标签页中引用可复用的规则集和代理分组。选中的资源会出现在模板上下文中：

- `.RuleSets` 包含 Clash 风格规则集。每个规则集只使用一个来源。`URL` 非空时生成 `http` provider，用 `Format` 和 `Interval` 指定文件格式及刷新间隔。`URL` 为空时生成 `inline` provider，用 `Rules` 填充 `payload`。`Behavior` 指定规则语法。`Type` 保留旧模板可读取的标签，默认值为 `list`。其他字段包括 `Id`、`Name`、`Config`（路由选项）和 `Enabled`。
- `.ProxyGroups` - 用于生成 Clash 或 sing-box 配置的代理分组。字段包括 `Id`、`Name`、`Type`、`Config`、`RuleSetIds`、`ParentId`、`Preference`、`BuiltinKey` 和 `Enabled`。
- `.Resources` - 聚合对象，包含 `RuleSets` 和 `ProxyGroups`。

`ParentId` 用于建立子分组到父分组的关系。实际匹配时，层级更深的子分组优先级高于父分组；这是匹配优先级，不是模板生成顺序。普通分组的 `Preference` 可为 `proxy-first` 或 `direct-first`。内置代理和直连是始终启用的独立出口，可改名、可绑定多个规则集，`Preference` 为空。只有普通分组可以建立父子关系。

`.RuleSets` 与 `.ProxyGroups` 可直接遍历。以下函数按资源关系查找对象；找不到时返回空值，可用 `with`/`if` 判断：

- `ruleSetByID <id>`、`proxyGroupByID <id>` - 按数据库 ID 查找资源。
- `proxyGroupByBuiltin` 按 `auto`、`proxy`、`direct`、`final` 查找内置组，支持改名。Auto 固定排在首位，默认隐藏，只测试节点。Proxy 的候选项依次为 Auto、Direct 和节点。Final 固定排在末尾。
- `clashProxyGroup $group $proxyNames` 生成包含类型参数、候选出口和隐藏状态的 Clash 分组。`singBoxProxyGroup $group $proxyNames` 生成 sing-box outbound，并将秒数转为时长字符串。两种客户端都支持选择器和 URL 测试。指定选择器的默认出口时，若该出口在候选列表中，Clash 会将它排在首位，sing-box 会将它写入 `default`。故障转移和负载均衡在 sing-box 中生成为选择器。
- `proxyGroupFinal` 返回 Final 的当前名称。在 Clash 的最后一条规则中使用 `MATCH`，在 sing-box 的 `route.final` 中使用同一名称。
- `proxyGroupParent <group>` - 查找直接父分组；根分组返回空值。
- `proxyGroupOutlet <group>` - 查找最近的启用祖先分组，作为默认出口。
- `ruleSetsForGroup <group>` - 按组的 `RuleSetIds` 返回绑定规则集。
- `proxyGroupsInDisplayOrder` 按面板树顺序返回分组，供 `proxy-groups` 使用。同级由小到大按 `Sort` 排列，父组显示在子组上方。`rules` 则遍历 `.ProxyGroups`：靠前的整条分支优先，每个分支先匹配子组，再匹配父组。
- `proxyGroupsForParent <id>` - 返回指定父组的直接子组；传 `0` 返回根分组。
- `proxyNames .Proxies` - 返回供 Clash 分组使用的节点名称数组；旧模板若先筛选支持的协议，也可传入 Sprig list，例如 `$supportedProxies`。
- `proxyGroupTargets <group> <proxyNames>` - 生成该组的 Clash 候选出口列表，按父组、`Preference`、内置代理/直连组、节点排列并去重；内置直连组输出 `DIRECT`。

生成 YAML 时继续由模板决定节点字段和匹配规则。内置分组只是可引用的资源，不会自动生成客户端特有的代理策略或 `rules`。若某条 RULE-SET 应指向子组或其父级出口，应在模板中明确写出目标；父子关系不会自动改写 Clash 的 `rules`。

## Clash 模板迁移示例

旧模板中 `proxies` 节点生成、流量/到期注释、URL rewrite 和自定义直连域名规则都可以保留。旧模板已经计算了 `$supportedProxies`，继续保留它的协议筛选，并改用 `{{ $proxyNames := proxyNames $supportedProxies }}` 生成分组节点列表。然后用下面的循环替换手写 `proxy-groups`、`rule-providers` 和对应的大量 `RULE-SET` 行。每条 `RULE-SET` 都指向绑定它的分组。比如 `Bilibili 港澳台` 的规则命中该组，`Bilibili` 是它的首选出口。按 `.ProxyGroups` 的顺序输出 `rules`，Clash 就会先匹配子组，再匹配父组。

```gotemplate
{{- $proxyNames := proxyNames $supportedProxies -}}
proxy-groups:
{{ range $group := proxyGroupsInDisplayOrder }}{{ if $group.Enabled }}
  - {{ clashProxyGroup $group $proxyNames | toJson }}
{{ end }}{{ end }}
rule-providers:
{{ range $ruleSet := .RuleSets }}
{{ if $ruleSet.Enabled }}
  {{ $ruleSet.Name | quote }}:
    type: {{ if $ruleSet.URL }}http{{ else }}inline{{ end }}
    behavior: {{ $ruleSet.Behavior | default "classical" }}
{{ if $ruleSet.URL }}    format: {{ $ruleSet.Format | default "text" }}
    url: {{ $ruleSet.URL | quote }}
    interval: {{ $ruleSet.Interval | default 86400 }}
{{ else }}    payload: {{ $ruleSet.Rules | default (list) | toJson }}
{{ end }}{{ end }}{{ end }}
rules:
{{ $fallback := proxyGroupFinal }}
{{- range $group := .ProxyGroups }}
{{- if $group.Enabled }}
{{- range $set := ruleSetsForGroup $group }}
{{- if $set.Enabled }}
  - {{ printf "RULE-SET,%s,%s" $set.Name $group.Name | quote }}
{{- end }}
{{- end }}
{{- end }}
{{- end }}
  - {{ printf "MATCH,%s" $fallback | quote }}
```

注意：模板字段使用 Go 结构体字段名（如 `.RuleSets`、`.ParentId`），不是管理 API 的 JSON 小写字段名。模板上下文中的节点凭据是生成时注入的 `.Password`；VMess/VLESS 应使用该字段而不是 `.UUID`。`shadowsocks` 2022 的模板需要继续按旧模板逻辑将服务端密钥与用户凭据组合。若需要保留用户流量/到期时间注释、URL rewrite、自定义规则顺序，应把这些模板段落继续保留在新模板中。
