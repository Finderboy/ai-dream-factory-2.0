<template>
  <div class="home">
    <!-- 顶部三个 Banner -->
    <div class="banner-row">
      <div class="banner banner-role" @click="go('video-role')">
        <div class="banner-text">
          <h3>AI人物角色定制</h3>
          <p>上传人物视频等，定制您的专属AI人物形象</p>
          <span class="banner-arrow">→</span>
        </div>
        <div class="banner-figure figure-role">👩🏻‍💼</div>
      </div>

      <div class="banner banner-batch" @click="go('ai-flow-video')">
        <div class="banner-text">
          <h3>批量AI视频创作</h3>
          <p>5种视频创作场景，自动化批量完成AI视频创作</p>
          <span class="banner-arrow">→</span>
        </div>
        <div class="banner-figure figure-batch">
          <div class="play">▶</div>
          <div class="faces">
            <span>🧑🏻</span><span>👩🏻</span><span>👨🏽</span><span>👩🏼</span>
          </div>
        </div>
      </div>

      <div class="banner banner-matrix" @click="go('video-publish')">
        <div class="banner-text">
          <h3>AI矩阵营销</h3>
          <p>发布到抖音\快手\视频号等主流平台，AI视频批量营销</p>
          <span class="banner-arrow">→</span>
        </div>
        <div class="banner-figure figure-matrix">
          <span class="social s1">f</span>
          <span class="social s2">▶</span>
          <span class="social s3">♫</span>
          <span class="social s4">K</span>
        </div>
      </div>
    </div>

    <!-- AI公共人物形象 -->
    <div class="people-section">
      <div class="section-head">
        <h2>AI公共人物形象</h2>
        <a class="more-link" @click="go('video-role')">AI公共人物形象库 &gt;</a>
      </div>

      <div class="tabs">
        <button
          v-for="tab in tabs"
          :key="tab"
          class="tab"
          :class="{ active: activeTab === tab }"
          @click="activeTab = tab"
        >
          {{ tab }}
        </button>
      </div>

      <div class="people-row">
        <div v-for="person in people" :key="person.id" class="person-card">
          <div class="person-photo" :style="{ background: person.bg }">
            <span class="avatar">{{ person.emoji }}</span>
          </div>
          <div class="person-meta">
            <span class="person-name">{{ person.name }}</span>
            <a class="view-btn" @click="go('video-role')">查看</a>
          </div>
        </div>
        <button class="next-btn" aria-label="下一组" @click="nextGroup">
          ›
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()
const go = (name) => router.push({ name })

const tabs = ['全部', '青年女性', '中年女性', '老年女性', '青年男性', '中年男性', '老年男性']
const activeTab = ref('全部')

const allPeople = [
  { id: 1, name: '智青', emoji: '🧑🏻‍💼', bg: 'linear-gradient(160deg,#e8eef5,#c7d4e2)' },
  { id: 2, name: '明远', emoji: '👨🏻', bg: 'linear-gradient(160deg,#f0e6d8,#d9c3a5)' },
  { id: 3, name: '慧兰', emoji: '👩🏻', bg: 'linear-gradient(160deg,#f7e0d8,#e8b7a6)' },
  { id: 4, name: '淑芬', emoji: '👩🏼', bg: 'linear-gradient(160deg,#e6e9f2,#c9cfe0)' },
  { id: 5, name: '雅雯', emoji: '👩🏻‍🦰', bg: 'linear-gradient(160deg,#e9e6de,#cfc9ba)' },
  { id: 6, name: '静怡', emoji: '👩🏽', bg: 'linear-gradient(160deg,#e3efe8,#bfd9c8)' },
  { id: 7, name: '建国', emoji: '👨🏼‍💼', bg: 'linear-gradient(160deg,#e8e4da,#ccc5b4)' },
  { id: 8, name: '志强', emoji: '👨🏻‍💼', bg: 'linear-gradient(160deg,#e2e7ef,#c0cbdb)' },
  { id: 9, name: '思远', emoji: '🧑🏽‍💼', bg: 'linear-gradient(160deg,#eae6e0,#d2c9bc)' },
  { id: 10, name: '文博', emoji: '👨🏻‍🦱', bg: 'linear-gradient(160deg,#e6e9e4,#c6cdc1)' }
]

const offset = ref(0)
const people = computed(() => {
  const n = 9
  const list = []
  for (let i = 0; i < n; i++) {
    list.push(allPeople[(offset.value + i) % allPeople.length])
  }
  return list
})
const nextGroup = () => (offset.value = (offset.value + 1) % allPeople.length)
</script>

<style scoped>
.home {
  max-width: 1400px;
  margin: 0 auto;
}
.banner-row {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
}
.banner {
  position: relative;
  height: 132px;
  border-radius: 12px;
  padding: 22px 24px;
  overflow: hidden;
  cursor: pointer;
  color: #fff;
  transition: transform 0.2s, box-shadow 0.2s;
}
.banner:hover {
  transform: translateY(-2px);
  box-shadow: 0 10px 24px rgba(0, 0, 0, 0.12);
}
.banner-role {
  background: linear-gradient(120deg, #ffb457 0%, #ff8f5e 55%, #ff9a6b 100%);
}
.banner-batch {
  background: linear-gradient(120deg, #9b7bff 0%, #7c5cff 60%, #8f6dff 100%);
}
.banner-matrix {
  background: linear-gradient(120deg, #3a2a63 0%, #2a1c4d 100%);
}
.banner-text {
  position: relative;
  z-index: 2;
  max-width: 60%;
}
.banner-text h3 {
  margin: 0 0 8px;
  font-size: 19px;
  font-weight: 700;
}
.banner-text p {
  margin: 0;
  font-size: 12px;
  line-height: 1.6;
  opacity: 0.9;
}
.banner-arrow {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  margin-top: 12px;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.28);
  font-size: 16px;
}
.banner-figure {
  position: absolute;
  right: 14px;
  top: 0;
  bottom: 0;
  width: 42%;
  display: flex;
  align-items: center;
  justify-content: center;
}
.figure-role .avatar,
.figure-role {
  font-size: 84px;
  line-height: 1;
}
.figure-role {
  align-items: flex-end;
}
.figure-batch {
  flex-direction: column;
  gap: 8px;
}
.figure-batch .play {
  width: 34px;
  height: 34px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.9);
  color: #7c5cff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 13px;
  padding-left: 2px;
}
.figure-batch .faces {
  display: flex;
  gap: 4px;
}
.figure-batch .faces span {
  width: 34px;
  height: 40px;
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.25);
  border: 1px solid rgba(255, 255, 255, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
}
.figure-matrix {
  flex-wrap: wrap;
  align-content: center;
  gap: 8px;
  padding-right: 10px;
}
.figure-matrix .social {
  width: 32px;
  height: 32px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 15px;
  font-weight: 700;
  color: #fff;
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.25);
}
.s1 { background: #1877f2; }
.s2 { background: #ff4d4f; }
.s3 { background: #fe2c55; }
.s4 { background: #ff7a00; }

.people-section {
  margin-top: 28px;
}
.section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.section-head h2 {
  margin: 0;
  font-size: 19px;
  font-weight: 700;
}
.more-link {
  font-size: 12px;
  color: var(--text-sub);
  cursor: pointer;
}
.more-link:hover {
  color: var(--primary);
}
.tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 16px 0 18px;
}
.tab {
  border: 1px solid #e7e9f0;
  background: #fff;
  color: #5a5f72;
  font-size: 12px;
  padding: 5px 14px;
  border-radius: 16px;
  cursor: pointer;
  transition: all 0.15s;
}
.tab:hover {
  border-color: #c9b9ff;
  color: var(--primary);
}
.tab.active {
  background: var(--primary);
  border-color: var(--primary);
  color: #fff;
}
.people-row {
  position: relative;
  display: flex;
  gap: 12px;
  padding-right: 36px;
}
.person-card {
  flex: 1 1 0;
  min-width: 0;
  max-width: 150px;
}
.person-photo {
  height: 168px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}
.person-photo .avatar {
  font-size: 56px;
  line-height: 1;
}
.person-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 6px;
}
.person-name {
  font-size: 12px;
  color: #44495c;
}
.view-btn {
  font-size: 12px;
  color: #44495c;
  cursor: pointer;
}
.view-btn:hover {
  color: var(--primary);
}
.next-btn {
  position: absolute;
  right: -2px;
  top: 60px;
  width: 28px;
  height: 40px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: #fff;
  color: #8a8fa3;
  font-size: 20px;
  cursor: pointer;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
}
.next-btn:hover {
  color: var(--primary);
  border-color: #c9b9ff;
}
</style>
