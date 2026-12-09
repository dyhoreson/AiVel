# AIVEL Frontend

Aplicativo mobile React Native com Expo e Expo Router.

## Windows

```powershell
cd frontend
Copy-Item .env.example .env
npm install
npx expo start
```

No Android Emulator, o endereço padrão da API é
`http://10.0.2.2:3000`. Em dispositivo físico, configure
`EXPO_PUBLIC_API_URL` para o endereço da rede do computador.

## Telas implementadas

- Login
- Cadastro
- Dashboard
- Criar quiz
- Biblioteca
- Perfil
- Execução do quiz
- Resultado básico

## Testes e build

```powershell
npx expo-doctor
npx expo export --platform android --output-dir dist/android
```
