# 地理与同城

## 采集什么、存什么

| 环节 | 数据 | 去向 |
|---|---|---|
| 客户端 | `expo-location` 前台取一次 `lat/lng`（精度 Balanced） | 只在内存里存在一次请求 |
| 上报 | `POST /me/location { lat, lng, city?, district? }` | 服务端**立刻**编码成 geohash |
| 落库 | `users.geohash_500m`（6 位，约 1.2km × 0.6km）+ `city` + `district` + `geo_updated_at` | 经纬度不落库、不写日志 |
| 拒绝授权 | 手动选城市，取城市中心点 | 只影响同城筛选与大致距离 |

`users` 表里没有任何 `lat`/`lng` 列（可查 `information_schema` 验证），只有 `geohash_500m`。

## 距离怎么算

```
geohash(6) --decode--> 网格中心点 (lat,lng) --haversine--> 米
```

- 双方都只有网格中心点，所以**误差 ≤ 半个网格对角线 ≈ 0.7km**。
- 展示保留一位小数（`3.4km`）；超过 50km 建议只显示城市名。
- 距离存在 `feed_scores.distance_m`，按「观察者 → 对方」一行，位置更新时重算。
- 为什么不用精确坐标：距离只用于展示与筛选，精确到米没有产品价值，却带来位置泄露风险。

## 同城

- `users.city` 存城市，`user_prefs.same_city_only` 控制是否只推同城。
- `GET /feed` 在 SQL 里加 `and u.city = viewer.city`；发现页顶部的「全国 / 同城」chip 直接改这个偏好并刷新 feed。
- 区县（`district`）只做展示，不参与筛选。

## 刷新时机（客户端策略）

| 时机 | 行为 |
|---|---|
| 首次进入定位页 | 请求权限 → 取一次 |
| 进入发现页 | 若距上次 > 30 分钟，重取一次 |
| 位置移动 > 500m | 重取并上报（`expo-location` 的 distanceInterval） |
| 手动切城市 | 用城市中心点上报 |

## 隐私控制

1. **默认不采集**：不给权限就用手动城市，功能不受限。
2. **隐藏距离**：设置里打开后，接口不下发 `distanceKm`，卡片显示「距离隐藏」。
3. **网格模糊**：即便泄露数据库，也只能定位到约 1km 的格。
4. **注销**：`POST /me/delete` 会清空 `geohash_500m` 与城市。

## 为什么没有全屏地图

- **资质**：国内上线地图需要地图服务商 key + 测绘资质，个人/小团队拿不到。
- **隐私**：交友产品把「附近的人」画在地图上，等于公开位置，监管与舆论风险都高。
- **产品价值**：用户真正要的是「同城 / 3km 内」，不是看地图点位。

当前 UI 用 **MapPin 图标 + 距离文本 + 同城 chip** 表达位置，不用地图瓦片。

要地图时（例如「附近活动」），按同样的适配器思路加一层：

```ts
export interface MapProvider {   // server 或 client 均可
  staticMap(center: { lat: number; lng: number }, zoom: number): Promise<{ url: string }>;
}
// 高德 / 腾讯 / Mapbox 各实现一份，key 走环境变量
```

## 接口

```
POST /v1/me/location
  { "lat": 39.9087, "lng": 116.4575, "city": "北京", "district": "朝阳区" }
  → { "city": "北京", "district": "朝阳区", "geoUpdatedAt": "..." }

GET /v1/feed
  → items[].distanceKm      // hideDistance=true 时字段缺失
  → 受 sameCityOnly / ageRange / distanceKm / gender / verifiedOnly 共同筛选
```

## 实现位置

| 文件 | 内容 |
|---|---|
| `server/src/geo.ts` | geohash 编码/解码、haversine |
| `server/src/index.ts` | `POST /me/location`、feed 过滤、距离重算 |
| `app/src/screens/Location.tsx` | 授权说明、手动选城市、三条隐私承诺 |
| `app/src/screens/Discover.tsx` | 全国/同城 chip |
| `app/src/screens/Settings.tsx` | 同城开关、所在城市、隐藏距离 |
