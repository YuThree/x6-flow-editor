<template>
  <div id="app">
    <FlowEditor />
  </div>
</template>

<script>
import FlowEditor from './components/FlowEditor.vue'

export default {
  name: 'App',
  components: {
    FlowEditor
  }
}
</script>

<style>
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

html, body, #app {
  width: 100%;
  height: 100%;
  overflow: hidden;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
}
</style>
