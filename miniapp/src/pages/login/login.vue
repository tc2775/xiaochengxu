<template>
  <view class="login-page">
    <view class="hero">
      <view class="logo">88</view>
      <view class="title">88bi8 商家助手</view>
      <view class="subtitle">移动端 CRM · 客户 · 订单 · 业绩</view>
    </view>

    <view class="card">
      <button class="wx-btn" :loading="loading" @click="handleWechatLogin">
        微信一键登录
      </button>

      <view class="divider"><text>开发调试登录</text></view>

      <input
        v-model="username"
        class="input"
        placeholder="请输入账号"
        placeholder-class="placeholder"
      />
      <input
        v-model="password"
        class="input"
        password
        placeholder="密码"
        placeholder-class="placeholder"
      />
      <button class="account-btn" :loading="loading" @click="handleAccountLogin">
        账号登录
      </button>

      <view class="tips">请使用管理员分配的账号登录，或使用微信一键登录</view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useUserStore } from '@/store/user'

const userStore = useUserStore()
const loading = ref(false)
const username = ref('')
const password = ref('')

async function handleWechatLogin() {
  loading.value = true
  try {
    await userStore.loginByWechat()
    uni.showToast({ title: '登录成功', icon: 'success' })
    setTimeout(() => {
      uni.switchTab({ url: '/pages/index/index' })
    }, 300)
  } catch (error) {
    // toast already shown
  } finally {
    loading.value = false
  }
}

async function handleAccountLogin() {
  if (!username.value || !password.value) {
    uni.showToast({ title: '请输入账号密码', icon: 'none' })
    return
  }
  loading.value = true
  try {
    await userStore.loginByAccount(username.value, password.value)
    uni.showToast({ title: '登录成功', icon: 'success' })
    setTimeout(() => {
      uni.switchTab({ url: '/pages/index/index' })
    }, 300)
  } catch {
    // toast already shown
  } finally {
    loading.value = false
  }
}
</script>

<style scoped lang="scss">
.login-page {
  min-height: 100vh;
  padding: 160rpx 40rpx 80rpx;
  background: linear-gradient(165deg, #0b1b33 0%, #1677ff 55%, #69b1ff 100%);
}

.hero {
  color: #fff;
  margin-bottom: 60rpx;
}

.logo {
  width: 96rpx;
  height: 96rpx;
  border-radius: 24rpx;
  background: rgba(255, 255, 255, 0.2);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 36rpx;
  font-weight: 700;
  margin-bottom: 28rpx;
}

.title {
  font-size: 48rpx;
  font-weight: 700;
  margin-bottom: 12rpx;
}

.subtitle {
  font-size: 26rpx;
  opacity: 0.85;
}

.card {
  background: #fff;
  border-radius: 28rpx;
  padding: 40rpx 32rpx;
  box-shadow: 0 20rpx 60rpx rgba(0, 0, 0, 0.12);
}

.wx-btn {
  background: #07c160;
  color: #fff;
  border-radius: 48rpx;
  font-size: 30rpx;
  font-weight: 600;
  border: none;
}

.wx-btn::after {
  border: none;
}

.divider {
  margin: 36rpx 0 28rpx;
  text-align: center;
  color: #b0b4bb;
  font-size: 22rpx;
  position: relative;
}

.input {
  height: 88rpx;
  background: #f5f6f8;
  border-radius: 16rpx;
  padding: 0 24rpx;
  margin-bottom: 20rpx;
  font-size: 28rpx;
}

.placeholder {
  color: #b0b4bb;
}

.account-btn {
  margin-top: 8rpx;
  background: #1677ff;
  color: #fff;
  border-radius: 48rpx;
  font-size: 30rpx;
  border: none;
}

.account-btn::after {
  border: none;
}

.tips {
  margin-top: 28rpx;
  text-align: center;
  color: #8c8c8c;
  font-size: 22rpx;
  line-height: 1.5;
}
</style>
