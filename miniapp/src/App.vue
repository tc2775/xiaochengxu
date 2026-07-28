<script setup lang="ts">
import { onLaunch } from '@dcloudio/uni-app'
import { useUserStore } from '@/store/user'

onLaunch(() => {
  const userStore = useUserStore()
  userStore.hydrate()
})
</script>

<style lang="scss">
@page {
  background-color: #f5f6f8;
}

page {
  background: #f5f6f8;
  color: #1f2a37;
  font-size: 28rpx;
  box-sizing: border-box;
}

view,
text,
button,
input,
textarea {
  box-sizing: border-box;
}

.safe-bottom {
  padding-bottom: constant(safe-area-inset-bottom);
  padding-bottom: env(safe-area-inset-bottom);
}
</style>
