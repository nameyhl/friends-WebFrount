<script setup></script>
<template>
  <div class="noCircle">
    <div>
      您暂无圈子,请联系管理员新建圈子，加入圈子后即可使用。或<router-link to="/login"
        >去更换账号</router-link
      >
    </div>
  </div>
</template>
<style scoped lang="scss">
.noCircle {
  height: 100vh;
  display: flex;
  justify-content: center;
  align-items: center;
}
</style>
