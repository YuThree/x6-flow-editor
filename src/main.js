import Vue from 'vue'
import ElementUI from 'element-ui'
import 'element-ui/lib/theme-chalk/index.css'
import App from './App.vue'
import '@antv/x6-vue-shape'  // 启用 X6 Vue 节点支持

Vue.use(ElementUI, { size: 'small' })
Vue.config.productionTip = false

new Vue({
  render: h => h(App)
}).$mount('#app')
