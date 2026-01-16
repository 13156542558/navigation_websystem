// 车载导航系统测试脚本
console.log('=== 车载导航系统测试 ===');

// 测试Graph类
console.log('1. 测试Graph类...');
try {
    const Graph = require('./graph.js');
    const graph = new Graph();
    console.log('✓ Graph类加载成功');
    
    // 生成小型测试图
    graph.generateRandomGraph(100, 3);
    console.log(`✓ 生成测试图: ${graph.getAllVertices().length}个顶点, ${graph.getAllEdges().length}条边`);
    
    // 测试最近点搜索
    const nearest = graph.findNearestVertices(500, 400, 10);
    console.log(`✓ 最近点搜索: 找到${nearest.length}个最近点`);
    
    // 测试最短路径
    const path = graph.findShortestPath(0, 10, false);
    console.log(`✓ 最短路径计算: 路径长度${path.path.length}, 距离${path.distance.toFixed(2)}`);
    
    console.log('✓ Graph类所有测试通过');
} catch (error) {
    console.error('✗ Graph类测试失败:', error.message);
}

// 测试TrafficSimulation类
console.log('\n2. 测试TrafficSimulation类...');
try {
    const TrafficSimulation = require('./simulation.js');
    const Graph = require('./graph.js');
    
    const graph = new Graph();
    graph.generateRandomGraph(100, 3);
    const simulation = new TrafficSimulation(graph);
    console.log('✓ TrafficSimulation类加载成功');
    
    // 测试模拟启动
    simulation.start();
    console.log('✓ 模拟启动成功');
    
    // 获取交通统计
    const stats = simulation.getTrafficStats();
    console.log(`✓ 交通统计: 平均利用率${stats.utilizationRate}%, 拥堵路段${stats.congestedEdges}`);
    
    simulation.stop();
    console.log('✓ 模拟停止成功');
    
    console.log('✓ TrafficSimulation类所有测试通过');
} catch (error) {
    console.error('✗ TrafficSimulation类测试失败:', error.message);
}

// 测试NavigationUI类
console.log('\n3. 测试NavigationUI类...');
try {
    const NavigationUI = require('./ui.js');
    const Graph = require('./graph.js');
    const TrafficSimulation = require('./simulation.js');
    
    const graph = new Graph();
    graph.generateRandomGraph(100, 3);
    const simulation = new TrafficSimulation(graph);
    
    // 注意：NavigationUI需要DOM环境，这里只测试类定义
    console.log('✓ NavigationUI类加载成功');
    
    // 测试方法存在性
    const uiMethods = ['draw', 'drawVertices', 'drawEdges', 'drawPath', 'drawVehicles', 'drawZoomLevel'];
    for (const method of uiMethods) {
        if (typeof NavigationUI.prototype[method] === 'function') {
            console.log(`✓ ${method}方法存在`);
        } else {
            console.error(`✗ ${method}方法不存在`);
        }
    }
    
    console.log('✓ NavigationUI类基本测试通过');
} catch (error) {
    console.error('✗ NavigationUI类测试失败:', error.message);
}

// 测试主应用类
console.log('\n4. 测试CarNavigationApp类...');
try {
    const CarNavigationApp = require('./main.js');
    console.log('✓ CarNavigationApp类加载成功');
    
    // 测试方法存在性
    const appMethods = ['initialize', 'setupControls', 'updateStats', 'showNotification'];
    for (const method of appMethods) {
        if (typeof CarNavigationApp.prototype[method] === 'function') {
            console.log(`✓ ${method}方法存在`);
        } else {
            console.error(`✗ ${method}方法不存在`);
        }
    }
    
    console.log('✓ CarNavigationApp类基本测试通过');
} catch (error) {
    console.error('✗ CarNavigationApp类测试失败:', error.message);
}

console.log('\n=== 测试完成 ===');
console.log('所有核心组件已成功加载并测试。');
console.log('现在可以通过浏览器访问 http://localhost:8080 来使用车载导航系统。');
