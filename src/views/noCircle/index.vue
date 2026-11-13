<script setup></script>
<template>
  <div class="noCircle">
    <div class="deco d1"></div>
    <div class="deco d2"></div>
    <div class="noCircleCard">
      <div class="mark">友</div>
      <h1>你还没有加入圈子</h1>
      <p class="sub">
        老友记的一切都从「圈子」开始，地图、相册、回忆和聊天都属于某个圈子。
      </p>
      <div class="steps">
        <div class="step">
          <div class="n">1</div>
          <div class="stepText">
            <b>联系管理员</b>
            <span>让朋友把你加进已有的圈子</span>
          </div>
        </div>
        <div class="step">
          <div class="n">2</div>
          <div class="stepText">
            <b>换一个账号试试</b>
            <span>如果已经加入过圈子，重新登录即可进入</span>
          </div>
        </div>
      </div>
      <router-link class="changeBtn" to="/login">去更换账号</router-link>
    </div>
  </div>
</template>
<style scoped lang="scss">
.noCircle {
  position: relative;
  height: 100vh;
  display: flex;
  justify-content: center;
  align-items: center;
  background-color: var(--paper);
  overflow: hidden;
}

.deco {
  position: absolute;
  border-radius: 50%;
  filter: blur(70px);
  opacity: 0.45;
  pointer-events: none;
}

.d1 {
  width: 360px;
  height: 360px;
  background: #f6c67b;
  top: -110px;
  right: -80px;
}

.d2 {
  width: 300px;
  height: 300px;
  background: #f0a583;
  bottom: -90px;
  left: -60px;
}

.noCircleCard {
  position: relative;
  z-index: 1;
  width: 460px;
  max-width: calc(100vw - 32px);
  padding: 42px 40px 36px;
  text-align: center;
  background-color: var(--card);
  border: 1px solid var(--line);
  border-radius: 18px;
  box-shadow: var(--shadow);
}

@include mobile {
  .noCircleCard {
    padding: 30px 22px 26px;
    border-radius: 16px;
  }
}

.mark {
  width: 52px;
  height: 52px;
  margin: 0 auto 18px;
  border-radius: 17px;
  background: linear-gradient(135deg, var(--accent), var(--gold));
  color: #fff;
  font-family: var(--display);
  font-weight: 900;
  font-size: 26px;
  display: grid;
  place-items: center;
  box-shadow: 0 10px 22px rgba(217, 108, 63, 0.32);
}

h1 {
  font-size: 22px;
  font-weight: 700;
  letter-spacing: 1px;
  color: var(--ink);
}

.sub {
  margin-top: 8px;
  font-size: 13px;
  line-height: 1.7;
  color: var(--ink-2);
}

.steps {
  text-align: left;
  margin: 24px 0 28px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.step {
  display: flex;
  gap: 14px;
  align-items: flex-start;
}

.n {
  width: 26px;
  height: 26px;
  flex-shrink: 0;
  border-radius: 50%;
  background-color: var(--accent-soft);
  color: var(--accent-deep);
  font-family: var(--display);
  font-weight: 700;
  font-size: 13px;
  display: grid;
  place-items: center;
}

.stepText {
  b {
    display: block;
    font-size: 13px;
    color: var(--ink);
  }

  span {
    display: block;
    margin-top: 2px;
    font-size: 12px;
    color: var(--ink-3);
  }
}

.changeBtn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 42px;
  padding: 0 26px;
  border-radius: 12px;
  background-color: var(--accent);
  color: #fff;
  font-size: 14px;
  font-weight: 500;
  letter-spacing: 1px;
  text-decoration: none;
  box-shadow: 0 4px 12px rgba(217, 108, 63, 0.3);
  transition: 0.18s;

  &:hover {
    background-color: var(--accent-deep);
    transform: translateY(-1px);
  }
}
</style>
