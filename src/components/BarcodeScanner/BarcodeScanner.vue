<template>
  <div class="barcode-scanner">
    <!-- 扫描器视频区域 -->
    <div class="scanner-container">
      <div ref="scannerRef" class="scanner-viewport"></div>

      <!-- 扫描框指示器 -->
      <div class="scan-region">
        <div class="corner top-left"></div>
        <div class="corner top-right"></div>
        <div class="corner bottom-left"></div>
        <div class="corner bottom-right"></div>
        <div class="scan-line"></div>
      </div>

      <!-- 提示信息 -->
      <div class="scan-hint">
        <el-icon><Aim /></el-icon>
        <span>请将条形码对准扫描框</span>
      </div>
    </div>

    <!-- 控制按钮区 -->
    <div class="scanner-controls">
      <el-button @click="startScanner" type="primary" :disabled="isScanning">
        <el-icon><VideoCamera /></el-icon> 开启扫描
      </el-button>
      <el-button @click="stopScanner" type="danger" :disabled="!isScanning">
        <el-icon><Close /></el-icon> 关闭扫描
      </el-button>
      <el-button @click="switchCamera" :disabled="!isScanning">
        <el-icon><Refresh /></el-icon> 切换摄像头
      </el-button>
    </div>

    <!-- 扫描结果展示 -->
    <transition name="slide-fade">
      <el-card v-if="lastScanResult" class="scan-result">
        <div class="result-header">
          <el-icon class="success-icon" color="#67C23A"><SuccessFilled /></el-icon>
          <span>扫描成功</span>
        </div>
        <div class="result-content">
          <el-descriptions :column="2" border>
            <el-descriptions-item label="条形码">
              {{ lastScanResult.barcode }}
            </el-descriptions-item>
            <el-descriptions-item label="商品名称">
              {{ lastScanResult.name }}
            </el-descriptions-item>
            <el-descriptions-item label="SKU编码">
              {{ lastScanResult.sku }}
            </el-descriptions-item>
            <el-descriptions-item label="当前库存">
              <el-tag :type="lastScanResult.stock < 50 ? 'danger' : 'success'">
                {{ lastScanResult.stock }} 件
              </el-tag>
            </el-descriptions-item>
            <el-descriptions-item label="单价">
              ¥ {{ lastScanResult.price }}
            </el-descriptions-item>
            <el-descriptions-item label="存放位置">
              {{ lastScanResult.location }}
            </el-descriptions-item>
          </el-descriptions>
        </div>
        <div class="result-actions">
          <el-button type="success" @click="handleQuickInbound">
            <el-icon><Upload /></el-icon> 快速入库
          </el-button>
          <el-button type="warning" @click="handleQuickOutbound">
            <el-icon><Download /></el-icon> 快速出库
          </el-button>
          <el-button @click="viewDetails">
            <el-icon><View /></el-icon> 查看详情
          </el-button>
        </div>
      </el-card>
    </transition>
  </div>
</template>

<script setup>
import { ref, onUnmounted } from 'vue'
import Quagga from 'quagga'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getProductByBarcode, quickInbound, quickOutbound } from '@/api/inventory'

const emit = defineEmits(['scan-success', 'close'])

const scannerRef = ref(null)
const isScanning = ref(false)
const lastScanResult = ref(null)
const currentCamera = ref('environment')

// 去重机制
let lastDetectedCode = ''
let lastDetectedTime = 0

// 启动扫描器
const startScanner = async () => {
  try {
    Quagga.init({
      inputStream: {
        name: "Live",
        type: "LiveStream",
        target: scannerRef.value,
        constraints: {
          width: 640,
          height: 480,
          facingMode: currentCamera.value
        }
      },
      decoder: {
        readers: [
          "ean_reader",
          "ean_8_reader",
          "code_128_reader",
          "code_39_reader",
          "upc_reader",
          "upc_e_reader"
        ],
        multiple: false
      },
      locate: true,
      locator: {
        patchSize: "medium",
        halfSample: true
      },
      numOfWorkers: navigator.hardwareConcurrency || 4,
      frequency: 10,
      debug: false
    }, (err) => {
      if (err) {
        handleCameraError(err)
        return
      }

      Quagga.start()
      isScanning.value = true
      ElMessage.success('扫描器已启动，请对准条形码')
    })

    // 监听扫描结果
    Quagga.onDetected(onBarcodeDetected)

  } catch (error) {
    ElMessage.error('启动扫描器失败: ' + error.message)
  }
}

// 停止扫描器
const stopScanner = () => {
  try {
    Quagga.stop()
    Quagga.offDetected(onBarcodeDetected)
  } catch (e) {
    // ignore
  }
  isScanning.value = false
  ElMessage.info('扫描器已关闭')
}

// 切换摄像头
const switchCamera = async () => {
  currentCamera.value = currentCamera.value === 'user' ? 'environment' : 'user'
  stopScanner()
  await new Promise(resolve => setTimeout(resolve, 500))
  startScanner()
  ElMessage.info('已切换到' + (currentCamera.value === 'user' ? '前置' : '后置') + '摄像头')
}

// 条形码识别回调
const onBarcodeDetected = async (result) => {
  if (!result?.codeResult?.code) return

  const barcode = result.codeResult.code
  const now = Date.now()

  // 去重: 500ms内相同条形码不重复处理
  if (barcode === lastDetectedCode && now - lastDetectedTime < 500) {
    return
  }

  lastDetectedCode = barcode
  lastDetectedTime = now

  console.log('检测到条形码:', barcode)

  // 播放提示音
  playBeep()

  // 查询商品信息
  try {
    const res = await getProductByBarcode(barcode)
    const product = res.data || res

    if (product && product.name) {
      lastScanResult.value = {
        barcode: barcode,
        name: product.name,
        sku: product.sku,
        stock: product.stock,
        price: product.price,
        location: product.location,
        id: product.id
      }

      ElMessage.success({
        message: `识别成功: ${product.name}`,
        duration: 2000
      })

      emit('scan-success', lastScanResult.value)
    } else {
      ElMessage.warning('未找到该商品，条形码: ' + barcode)
      lastScanResult.value = {
        barcode: barcode,
        name: '未知商品',
        sku: '-',
        stock: 0,
        price: 0,
        location: '-'
      }
    }
  } catch (error) {
    ElMessage.error('查询商品信息失败')
    lastScanResult.value = {
      barcode: barcode,
      name: '未知商品（查询失败）',
      sku: '-',
      stock: 0,
      price: 0,
      location: '-'
    }
  }
}

// 播放提示音
const playBeep = () => {
  try {
    const audioContext = new (window.AudioContext || window.webkitAudioContext)()
    const oscillator = audioContext.createOscillator()
    const gainNode = audioContext.createGain()

    oscillator.connect(gainNode)
    gainNode.connect(audioContext.destination)

    oscillator.frequency.value = 800
    oscillator.type = 'sine'
    gainNode.gain.value = 0.3

    oscillator.start(audioContext.currentTime)
    oscillator.stop(audioContext.currentTime + 0.1)
  } catch (error) {
    console.warn('播放提示音失败:', error)
  }
}

// 快速入库
const handleQuickInbound = async () => {
  if (!lastScanResult.value) return

  try {
    const { value } = await ElMessageBox.prompt('请输入入库数量', '快速入库', {
      confirmButtonText: '确认入库',
      cancelButtonText: '取消',
      inputPattern: /^\d+$/,
      inputErrorMessage: '请输入有效的数字'
    })

    await quickInbound({
      productId: lastScanResult.value.id,
      barcode: lastScanResult.value.barcode,
      quantity: parseInt(value),
      operator: '管理员',
      scanType: 1
    })

    ElMessage.success(`${lastScanResult.value.name} 入库 ${value} 件成功`)

    // 刷新库存数据
    try {
      const res = await getProductByBarcode(lastScanResult.value.barcode)
      const updatedProduct = res.data || res
      if (updatedProduct) {
        lastScanResult.value.stock = updatedProduct.stock
      }
    } catch (e) {
      // ignore refresh error
    }
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('入库失败: ' + (error.message || ''))
    }
  }
}

// 快速出库
const handleQuickOutbound = async () => {
  if (!lastScanResult.value) return

  try {
    const { value } = await ElMessageBox.prompt('请输入出库数量', '快速出库', {
      confirmButtonText: '确认出库',
      cancelButtonText: '取消',
      inputPattern: /^\d+$/,
      inputErrorMessage: '请输入有效的数字'
    })

    const quantity = parseInt(value)

    if (quantity > lastScanResult.value.stock) {
      ElMessage.error('出库数量超过当前库存')
      return
    }

    await quickOutbound({
      productId: lastScanResult.value.id,
      barcode: lastScanResult.value.barcode,
      quantity: quantity,
      operator: '管理员',
      scanType: 1
    })

    ElMessage.success(`${lastScanResult.value.name} 出库 ${quantity} 件成功`)

    // 刷新库存数据
    try {
      const res = await getProductByBarcode(lastScanResult.value.barcode)
      const updatedProduct = res.data || res
      if (updatedProduct) {
        lastScanResult.value.stock = updatedProduct.stock
      }
    } catch (e) {
      // ignore refresh error
    }
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('出库失败: ' + (error.message || ''))
    }
  }
}

// 查看详情
const viewDetails = () => {
  emit('close')
}

// 摄像头错误处理
const handleCameraError = (error) => {
  console.error('摄像头错误:', error)

  if (error.name === 'NotAllowedError') {
    ElMessage.error('请允许浏览器访问摄像头')
  } else if (error.name === 'NotFoundError') {
    ElMessage.error('未检测到摄像头设备')
  } else if (error.name === 'NotReadableError') {
    ElMessage.error('摄像头已被其他应用占用')
  } else {
    ElMessage.error('启动摄像头失败: ' + (error.message || '未知错误'))
  }
}

// 组件卸载时清理
onUnmounted(() => {
  if (isScanning.value) {
    try {
      Quagga.stop()
      Quagga.offDetected(onBarcodeDetected)
    } catch (e) {
      // ignore
    }
  }
})
</script>

<style scoped>
.barcode-scanner {
  padding: 10px;
}

.scanner-container {
  position: relative;
  width: 100%;
  max-width: 640px;
  height: 480px;
  margin: 0 auto 20px;
  background: #000;
  border-radius: 8px;
  overflow: hidden;
}

.scanner-viewport {
  width: 100%;
  height: 100%;
}

.scanner-viewport :deep(video) {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.scanner-viewport :deep(canvas) {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
}

.scan-region {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 450px;
  height: 200px;
  pointer-events: none;
  z-index: 10;
}

.corner {
  position: absolute;
  width: 30px;
  height: 30px;
  border: 3px solid #67C23A;
}

.corner.top-left {
  top: 0;
  left: 0;
  border-right: none;
  border-bottom: none;
  border-top-left-radius: 8px;
}

.corner.top-right {
  top: 0;
  right: 0;
  border-left: none;
  border-bottom: none;
  border-top-right-radius: 8px;
}

.corner.bottom-left {
  bottom: 0;
  left: 0;
  border-right: none;
  border-top: none;
  border-bottom-left-radius: 8px;
}

.corner.bottom-right {
  bottom: 0;
  right: 0;
  border-left: none;
  border-top: none;
  border-bottom-right-radius: 8px;
}

.scan-line {
  position: absolute;
  width: 100%;
  height: 2px;
  background: linear-gradient(to right, transparent, #67C23A, transparent);
  animation: scan 2s linear infinite;
  box-shadow: 0 0 10px #67C23A;
}

@keyframes scan {
  0%, 100% { top: 0; }
  50% { top: 100%; }
}

.scan-hint {
  position: absolute;
  bottom: 30px;
  left: 50%;
  transform: translateX(-50%);
  color: #fff;
  font-size: 16px;
  display: flex;
  align-items: center;
  gap: 8px;
  background: rgba(0, 0, 0, 0.7);
  padding: 10px 20px;
  border-radius: 20px;
  backdrop-filter: blur(5px);
  z-index: 10;
}

.scanner-controls {
  text-align: center;
  margin-bottom: 20px;
}

.scanner-controls .el-button {
  margin: 0 8px;
}

.scan-result {
  animation: slideUp 0.4s ease-out;
}

@keyframes slideUp {
  from {
    opacity: 0;
    transform: translateY(30px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.result-header {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 18px;
  font-weight: bold;
  color: #67C23A;
  margin-bottom: 15px;
}

.success-icon {
  font-size: 28px;
}

.result-content {
  margin-bottom: 20px;
}

.result-actions {
  text-align: right;
  padding-top: 15px;
  border-top: 1px solid #EBEEF5;
}

.result-actions .el-button {
  margin-left: 10px;
}

.slide-fade-enter-active {
  transition: all 0.3s ease-out;
}

.slide-fade-leave-active {
  transition: all 0.2s cubic-bezier(1, 0.5, 0.8, 1);
}

.slide-fade-enter-from,
.slide-fade-leave-to {
  transform: translateY(20px);
  opacity: 0;
}
</style>
