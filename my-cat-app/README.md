# PawCare

基于 Expo、React Native 和 FastAPI 的猫咪健康管理助手。

## 启动后端

后端必须监听所有网卡，iPhone 才能通过局域网访问：

```powershell
Set-Location "D:\Project\my-cat\my-cat-api"
.\.venv\Scripts\python.exe -m uvicorn my_cat_api.main:app --reload --host 0.0.0.0 --port 8000
```

## 启动前端

```powershell
Set-Location "D:\Project\my-cat\my-cat-app"
npx expo start
```

然后用 iPhone 相机扫描终端二维码，并选择在 Expo Go 中打开。

`.env.local` 默认连接：

```dotenv
EXPO_PUBLIC_API_URL=http://192.168.0.102:8000
```

如果电脑的局域网 IP 变化，需要更新该地址。手机和电脑必须连接同一个 Wi-Fi。
