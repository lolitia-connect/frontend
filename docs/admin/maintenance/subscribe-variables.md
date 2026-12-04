# Template Variable Reference

## Proxy Object Fields

### Basic Fields
- `Name` - Node name
- `Server` - Server address
- `Port` - Server port
- `Type` - Protocol type
- `Tags` - Tag array
- `Sort` - Sort order

### Security Options
- `Security` - Security protocol
- `SNI` - TLS server name
- `AllowInsecure` - Allow insecure connections
- `Fingerprint` - Client fingerprint
- `RealityServerAddr` - Reality server address
- `RealityPublicKey` - Reality public key
- `RealityShortId` - Reality short ID

### Transport Options
- `Transport` - Transport protocol (ws, http, grpc)
- `Host` - Host for WebSocket/HTTP
- `Path` - Path for HTTP/HTTPS
- `ServiceName` - gRPC service name

### Protocol-Specific Fields

#### Shadowsocks
- `Method` - Encryption method
- `Cipher` - Cipher algorithm
- `ServerKey` - Server key

#### Vmess/Vless
- `UUID` - User ID
- `Flow` - Flow control mode
- `Encryption` - Encryption type

#### Trojan
- `Password` - Password

#### Hysteria2
- `UpMbps` - Upload bandwidth
- `DownMbps` - Download bandwidth
- `ObfsPassword` - Obfuscation password

#### TUIC
- `CongestionController` - Congestion control algorithm
- `UDPRelayMode` - UDP relay mode

## UserInfo Fields

- `Password` - Raw subscription credential. Each item in `.Proxies` also has `.Password`, the protocol-ready credential; for Nowhere it contains the NW3 shared key.
- `ExpiredAt` - Expiration time
- `Download` - Downloaded traffic
- `Upload` - Uploaded traffic
- `Traffic` - Total traffic
- `SubscribeURL` - Subscription link

## Shared Subscription Resources

Each client application can reference reusable rule sets and proxy groups from the **Resources** tab in the client form. The selected resources are available in the template context:

- `.RuleSets` contains Clash-style rule sets. Each has one source. A non-empty `URL` identifies an `http` provider with a file `Format` and refresh `Interval`. An empty `URL` identifies an `inline` provider whose `Rules` form the `payload`. `Behavior` specifies the rule syntax. `Type` holds a label for legacy templates and defaults to `list`. Other fields include `Id`, `Name`, `Config` (routing options), and `Enabled`.
- `.ProxyGroups` - Proxy groups for Clash or sing-box output. Fields include `Id`, `Name`, `Type`, `Config`, `RuleSetIds`, `ParentId`, `Preference`, `BuiltinKey`, and `Enabled`.
- `.Resources` - Aggregate object containing `RuleSets` and `ProxyGroups`.

The template engine also provides:

- `ruleSetByID <id>` and `proxyGroupByID <id>` - look up a resource by ID.
- `proxyGroupByBuiltin` looks up `auto`, `proxy`, `direct`, or `final` across renames. Auto is first, hidden by default, and tests nodes. Proxy lists Auto, Direct, and then the nodes. Final is always last.
- `clashProxyGroup $group $proxyNames` builds a Clash group with its candidate outlets, type-specific options, and visibility. `singBoxProxyGroup $group $proxyNames` builds a sing-box outbound and converts numeric seconds into duration strings. Both clients support selectors and URL testing. When a selector's default outlet is one of its candidates, Clash lists it first and sing-box sets `default` to its name. In sing-box, fallback and load-balance groups are exported as selectors.
- `proxyGroupFinal` returns the current name of Final for the last Clash `MATCH` rule or the sing-box `route.final` field.
- `proxyGroupParent <group>` - look up the immediate parent group; returns no value for a root group.
- `proxyGroupOutlet <group>` - look up the nearest enabled ancestor to use as the default outlet.
- `ruleSetsForGroup <group>` - resolve the rule sets referenced by `RuleSetIds`.
- `proxyGroupsInDisplayOrder` returns groups in the order shown in the panel, with each parent followed by its children. Siblings follow ascending `Sort`. Use this helper for `proxy-groups`. For `rules`, iterate `.ProxyGroups` to match earlier branches first and children before their parent.
- `proxyGroupsForParent <id>` - return direct children; pass `0` for root groups.
- `proxyNames .Proxies` - return proxy node names for a client's proxy-group list. It also accepts a Sprig list such as `$supportedProxies` if the old template filters supported protocols first.
- `proxyGroupTargets <group> <proxyNames>` - generate a Clash candidate-outlet list, ordered by parent, `Preference`, built-in proxy/direct groups and nodes with duplicates removed; the built-in direct group emits `DIRECT`.

Example: `{{range $group := .ProxyGroups}}{{range $set := ruleSetsForGroup $group}}{{$group.Name}} uses {{$set.Name}};{{end}}{{end}}`.

A useful Clash migration example that replaces manually maintained `proxy-groups`, `rule-providers` and `RULE-SET` entries follows below. The template still controls the output format, group membership policy, rule order and final routing target; relationships in the management UI are data for the template, not a separate configuration compiler.

`ParentId` links a child group to its parent. During matching, deeper child groups have higher priority than their parents; this is matching precedence, not template generation order. Normal groups use `proxy-first` or `direct-first`. The built-in proxy and direct groups are always-on outlets. They can be renamed and can bind several rule sets. They have no parent, children or `Preference` of their own.

When a client has no IDs selected for a resource type, all resources of that type are supplied for backward compatibility. Use the resource IDs in the client form to scope a template to a specific set.

## Clash Template Migration Example

Keep the existing `proxies` generation, traffic/expiry comments, URL rewrites and custom direct-domain rules. In the old template, keep its `$supportedProxies` filtering and derive the names with `{{ $proxyNames := proxyNames $supportedProxies }}`. Replace the manually maintained `proxy-groups`, `rule-providers`, and associated `RULE-SET` entries with the following loops. Each `RULE-SET` targets the group it is bound to. A child group lists its parent as its first outlet. Iterating `.ProxyGroups` in order makes Clash match children's rules before their parents' rules.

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

The template engine uses Go struct field names such as `.ParentId`, not the lowercase JSON property names from the management API. The bound-group relationships provide reusable inputs; the template still decides the actual client routing policy and rule order.
