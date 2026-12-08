<template>
  <a-modal
    :open="open"
    :footer="null"
    :width="420"
    centered
    :closable="false"
    @update:open="$emit('update:open', $event)"
  >
    <div class="login-panel">
      <button class="close" @click="$emit('update:open', false)">×</button>
      <div class="logo">
        <span class="star">✦</span>
        <span class="zhai">摘星</span>
        <span class="factory">AI梦工厂</span>
      </div>
      <h2 class="title">登录 / 注册</h2>
      <p class="subtitle">欢迎使用摘星 AI梦工厂</p>

      <a-tabs v-model:activeKey="activeKey" centered class="login-tabs">
        <a-tab-pane key="code" tab="验证码登录">
          <a-form layout="vertical" class="login-form">
            <a-form-item label="手机号">
              <a-input v-model:value="phone" size="large" placeholder="请输入手机号" />
            </a-form-item>
            <a-form-item label="验证码">
              <a-input v-model:value="code" size="large" placeholder="请输入验证码">
                <template #suffix>
                  <a class="code-btn" @click="sendCode">{{ codeText }}</a>
                </template>
              </a-input>
            </a-form-item>
          </a-form>
        </a-tab-pane>
        <a-tab-pane key="pwd" tab="密码登录">
          <a-form layout="vertical" class="login-form">
            <a-form-item label="账号">
              <a-input v-model:value="phone" size="large" placeholder="手机号 / 邮箱" />
            </a-form-item>
            <a-form-item label="密码">
              <a-input-password v-model:value="pwd" size="large" placeholder="请输入密码" />
            </a-form-item>
          </a-form>
        </a-tab-pane>
      </a-tabs>

      <a-button type="primary" size="large" block class="submit" @click="onSubmit">
        登录
      </a-button>
      <p class="agree">登录即表示同意《用户协议》与《隐私政策》</p>
    </div>
  </a-modal>
</template>

<script setup>
import { ref } from 'vue'
import { message } from 'ant-design-vue'

defineProps({ open: Boolean })
const emit = defineEmits(['update:open'])

const activeKey = ref('code')
const phone = ref('')
const code = ref('')
const pwd = ref('')
const codeText = ref('获取验证码')

const sendCode = () => {
  if (!phone.value) {
    message.warning('请先输入手机号')
    return
  }
  let n = 60
  codeText.value = `${n}s 后重发`
  const timer = setInterval(() => {
    n--
    codeText.value = n > 0 ? `${n}s 后重发` : '获取验证码'
    if (n <= 0) clearInterval(timer)
  }, 1000)
  message.success('验证码已发送（原型演示）')
}

const onSubmit = () => {
  message.success('登录成功（原型演示，功能待接入）')
  emit('update:open', false)
}
</script>

<style scoped>
.login-panel {
  position: relative;
  padding: 8px 8px 4px;
  text-align: center;
}
.close {
  position: absolute;
  top: -4px;
  right: -4px;
  border: 0;
  background: transparent;
  font-size: 22px;
  color: #9aa0b0;
  cursor: pointer;
  line-height: 1;
}
.logo {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  margin-bottom: 18px;
}
.logo .star {
  font-size: 22px;
  color: var(--primary);
}
.logo .zhai {
  font-size: 22px;
  font-weight: 800;
  font-style: italic;
  color: var(--primary);
}
.logo .factory {
  font-size: 16px;
  font-weight: 700;
  color: #33384d;
}
.title {
  margin: 0;
  font-size: 20px;
  font-weight: 700;
}
.subtitle {
  margin: 6px 0 4px;
  font-size: 13px;
  color: var(--text-sub);
}
.login-tabs {
  margin-top: 8px;
}
.login-form {
  margin-top: 18px;
  text-align: left;
}
.code-btn {
  color: var(--primary);
  font-size: 13px;
  cursor: pointer;
}
.submit {
  margin-top: 8px;
  height: 44px;
  font-size: 15px;
}
.agree {
  margin: 14px 0 0;
  font-size: 12px;
  color: #a0a5b5;
}
</style>
