<script setup>
import GameView from './components/GameView.vue'
</script>

<template>
  <!-- Fullscreen game container (GameView handles its own UI overlays) -->
  <div class="min-h-screen w-full bg-sky-500">
    <GameView />
  </div>
</template>

<style scoped>
/* keep minimal global styles here if needed */
html, body, #app {
  height: 100%;
  margin: 0;
}
</style>
