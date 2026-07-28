<template>
  <div class="page-placeholder">
    <h2>{{ title }}</h2>
    <p>{{ description }}</p>
  </div>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    title?: string
    description?: string
  }>(),
  {
    title: '页面占位',
    description: '业务功能后续开发。',
  },
)
</script>

<style scoped>
.page-placeholder {
  background: #fff;
  border-radius: 8px;
  padding: 24px;
  min-height: 320px;
}

h2 {
  margin-bottom: 12px;
}

p {
  color: #909399;
}
</style>
