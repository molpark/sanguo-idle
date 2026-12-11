/* ============================================================
   scene3d.js - Three.js 场景管理器
   负责创建/销毁场景、相机、光照、渲染循环、帧率控制
   ============================================================ */

var Scene3D = (function() {
  'use strict';

  var scene = null;
  var camera = null;
  var renderer = null;
  var container = null;
  var animationId = null;
  var isRunning = false;
  var clock = null;

  // 可配置参数
  var config = {
    fov: 40,
    near: 0.1,
    far: 1000,
    cameraPos: { x: 0, y: 8, z: 18 },
    cameraLookAt: { x: 0, y: 2, z: 0 },
    bgColor: 0x1a1a2e,
    fogColor: 0x1a1a2e,
    fogNear: 8,
    fogFar: 20,
    pixelRatio: Math.min(window.devicePixelRatio, 2),
    shadowMapEnabled: true
  };

  // 动画回调列表
  var updateCallbacks = [];

  // ---------- 初始化 ----------

  function init(containerEl, options) {
    if (isRunning) {
      console.warn('Scene3D: already initialized');
      return;
    }

    if (!window.THREE) {
      console.error('Scene3D: THREE.js not loaded');
      return;
    }

    container = containerEl;
    if (options) {
      for (var key in options) {
        if (options.hasOwnProperty(key)) {
          config[key] = options[key];
        }
      }
    }

    // 场景
    scene = new THREE.Scene();
    scene.background = new THREE.Color(config.bgColor);
    scene.fog = new THREE.Fog(config.fogColor, config.fogNear, config.fogFar);

    // 相机
    var width = container.clientWidth || 800;
    var height = container.clientHeight || 400;
    camera = new THREE.PerspectiveCamera(config.fov, width / height, config.near, config.far);
    camera.position.set(config.cameraPos.x, config.cameraPos.y, config.cameraPos.z);
    camera.lookAt(config.cameraLookAt.x, config.cameraLookAt.y, config.cameraLookAt.z);

    // 渲染器
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setSize(width, height);
    renderer.setPixelRatio(config.pixelRatio);
    renderer.shadowMap.enabled = config.shadowMapEnabled;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    // 光照
    setupLights();

    // 时钟
    clock = new THREE.Clock();

    // 窗口大小变化
    window.addEventListener('resize', onResize);

    isRunning = true;
    animate();

    return { scene: scene, camera: camera, renderer: renderer };
  }

  // ---------- 光照 ----------

  function setupLights() {
    // 环境光（提亮整体）
    var ambient = new THREE.AmbientLight(0xffffff, 0.55);
    scene.add(ambient);

    // 主方向光（模拟太阳，带阴影）
    var dirLight = new THREE.DirectionalLight(0xffffff, 1.0);
    dirLight.position.set(5, 12, 6);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 1024;
    dirLight.shadow.mapSize.height = 1024;
    dirLight.shadow.camera.near = 0.5;
    dirLight.shadow.camera.far = 30;
    dirLight.shadow.camera.left = -10;
    dirLight.shadow.camera.right = 10;
    dirLight.shadow.camera.top = 10;
    dirLight.shadow.camera.bottom = -10;
    scene.add(dirLight);

    // 补光（左侧暖色）
    var fillLight = new THREE.DirectionalLight(0xffcc88, 0.4);
    fillLight.position.set(-6, 8, -4);
    scene.add(fillLight);

    // 底部补光（减少死黑，冷色调）
    var bottomLight = new THREE.DirectionalLight(0x6688ff, 0.25);
    bottomLight.position.set(0, -5, 5);
    scene.add(bottomLight);
  }

  // ---------- 渲染循环 ----------

  function animate() {
    if (!isRunning) return;

    animationId = requestAnimationFrame(animate);

    var delta = clock.getDelta();

    // 执行所有更新回调
    for (var i = 0; i < updateCallbacks.length; i++) {
      try {
        updateCallbacks[i](delta);
      } catch (e) {
        console.error('Scene3D update callback error:', e);
      }
    }

    renderer.render(scene, camera);
  }

  // ---------- 窗口大小 ----------

  function onResize() {
    if (!container || !camera || !renderer) return;

    var width = container.clientWidth;
    var height = container.clientHeight;

    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
  }

  // ---------- 销毁 ----------

  function dispose() {
    isRunning = false;

    if (animationId) {
      cancelAnimationFrame(animationId);
      animationId = null;
    }

    window.removeEventListener('resize', onResize);

    // 清理场景
    if (scene) {
      scene.traverse(function(obj) {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) {
            obj.material.forEach(function(m) { m.dispose(); });
          } else {
            obj.material.dispose();
          }
        }
      });
      scene = null;
    }

    if (renderer) {
      renderer.dispose();
      if (renderer.domElement && container) {
        container.removeChild(renderer.domElement);
      }
      renderer = null;
    }

    camera = null;
    container = null;
    clock = null;
    updateCallbacks = [];
  }

  // ---------- 动画回调 ----------

  function addUpdateCallback(fn) {
    if (typeof fn === 'function' && updateCallbacks.indexOf(fn) === -1) {
      updateCallbacks.push(fn);
    }
  }

  function removeUpdateCallback(fn) {
    var idx = updateCallbacks.indexOf(fn);
    if (idx !== -1) updateCallbacks.splice(idx, 1);
  }

  // ---------- Getters ----------

  function getScene() { return scene; }
  function getCamera() { return camera; }
  function getRenderer() { return renderer; }
  function getClock() { return clock; }
  function getIsRunning() { return isRunning; }

  // ---------- 相机控制 ----------

  function setCameraPosition(x, y, z) {
    if (camera) camera.position.set(x, y, z);
  }

  function setCameraLookAt(x, y, z) {
    if (camera) camera.lookAt(x, y, z);
  }

  // 暴露到全局
  return {
    init: init,
    dispose: dispose,
    addUpdateCallback: addUpdateCallback,
    removeUpdateCallback: removeUpdateCallback,
    getScene: getScene,
    getCamera: getCamera,
    getRenderer: getRenderer,
    getClock: getClock,
    getIsRunning: getIsRunning,
    setCameraPosition: setCameraPosition,
    setCameraLookAt: setCameraLookAt,
    onResize: onResize
  };

})();
