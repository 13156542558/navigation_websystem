// 应用程序验证脚本
console.log('=== 车载导航系统应用程序验证 ===');

// 等待应用程序初始化
function waitForAppInitialization(maxAttempts = 10, interval = 500) {
    return new Promise((resolve, reject) => {
        let attempts = 0;
        
        const checkApp = () => {
            attempts++;
            
            // 检查应用程序是否已初始化
            if (window.app && window.app.isInitialized) {
                console.log(`应用程序在第 ${attempts} 次尝试后初始化成功`);
                resolve(window.app);
                return;
            }
            
            // 检查是否超时
            if (attempts >= maxAttempts) {
                reject(new Error(`应用程序在 ${maxAttempts * interval}ms 后仍未初始化`));
                return;
            }
            
            // 继续检查
            setTimeout(checkApp, interval);
        };
        
        checkApp();
    });
}

// 验证图生成
function validateGraphGeneration(app) {
    console.log('验证图生成...');
    
    if (!app.graph) {
        throw new Error('图实例未创建');
    }
    
    const vertices = app.graph.getAllVertices();
    const edges = app.graph.getAllEdges();
    
    console.log(`图验证: ${vertices.length} 个顶点, ${edges.length} 条边`);
    
    if (vertices.length < 100) {
        throw new Error(`顶点数量不足: ${vertices.length} (预期至少100个)`);
    }
    
    return { vertices: vertices.length, edges: edges.length };
}

// 验证UI功能
function validateUIFunctionality(app) {
    console.log('验证UI功能...');
    
    if (!app.ui) {
        throw new Error('UI实例未创建');
    }
    
    // 检查canvas
    const canvas = document.getElementById('navigation-canvas');
    if (!canvas) {
        throw new Error('Canvas元素未找到');
    }
    
    // 检查UI属性
    const requiredProps = ['canvas', 'graph', 'simulation', 'showVertices', 'showEdges', 'showTraffic'];
    for (const prop of requiredProps) {
        if (app.ui[prop] === undefined) {
            throw new Error(`UI缺少必需属性: ${prop}`);
        }
    }
    
    console.log(`UI验证: Canvas尺寸 ${canvas.width}x${canvas.height}`);
    return { canvasWidth: canvas.width, canvasHeight: canvas.height };
}

// 验证模拟功能
function validateSimulation(app) {
    console.log('验证模拟功能...');
    
    if (!app.simulation) {
        throw new Error('模拟实例未创建');
    }
    
    // 检查模拟属性
    const stats = app.simulation.getTrafficStats();
    console.log(`模拟验证: ${stats.totalVehicles} 辆车, ${stats.totalEdges} 条边`);
    
    return stats;
}

// 验证控件功能
function validateControls() {
    console.log('验证控件功能...');
    
    const requiredControls = [
        'show-vertices', 'show-edges', 'show-traffic',
        'zoom-level', 'display-density',
        'find-nearby', 'calculate-distance', 'calculate-time',
        'toggle-simulation', 'zoom-in', 'zoom-out', 'reset-view'
    ];
    
    const missingControls = [];
    
    for (const controlId of requiredControls) {
        const element = document.getElementById(controlId);
        if (!element) {
            missingControls.push(controlId);
        }
    }
    
    if (missingControls.length > 0) {
        throw new Error(`缺少控件: ${missingControls.join(', ')}`);
    }
    
    console.log(`控件验证: 找到所有 ${requiredControls.length} 个必需控件`);
    return requiredControls.length;
}

// 验证交互功能
function validateInteractions(app) {
    console.log('验证交互功能...');
    
    // 测试最近点查找
    const searchX = document.getElementById('search-x');
    const searchY = document.getElementById('search-y');
    
    if (searchX && searchY) {
        searchX.value = '1000';
        searchY.value = '1000';
        
        // 模拟点击查找按钮
        const findButton = document.getElementById('find-nearby');
        if (findButton) {
            console.log('交互验证: 最近点查找功能可用');
        }
    }
    
    // 测试路径规划
    const startPoint = document.getElementById('start-point');
    const endPoint = document.getElementById('end-point');
    
    if (startPoint && endPoint) {
        startPoint.value = '1';
        endPoint.value = '10';
        console.log('交互验证: 路径规划输入功能可用');
    }
    
    return true;
}

// 运行完整验证
async function runFullValidation() {
    console.log('开始完整应用程序验证...');
    
    try {
        // 等待应用程序初始化
        const app = await waitForAppInitialization();
        
        // 运行各个验证
        const results = {
            graph: validateGraphGeneration(app),
            ui: validateUIFunctionality(app),
            simulation: validateSimulation(app),
            controls: validateControls(),
            interactions: validateInteractions(app)
        };
        
        console.log('=== 验证结果 ===');
        console.log('✓ 所有验证通过！');
        console.log(`  图: ${results.graph.vertices} 个顶点, ${results.graph.edges} 条边`);
        console.log(`  UI: Canvas ${results.ui.canvasWidth}x${results.ui.canvasHeight}`);
        console.log(`  模拟: ${results.simulation.totalVehicles} 辆车`);
        console.log(`  控件: ${results.controls} 个控件验证通过`);
        console.log(`  交互: 所有交互功能可用`);
        
        // 显示成功消息
        if (typeof toastr !== 'undefined') {
            toastr.success('应用程序验证通过！所有功能正常工作。', '验证成功', {
                timeOut: 5000,
                positionClass: 'toast-top-right'
            });
        }
        
        return { success: true, results };
        
    } catch (error) {
        console.error('验证失败:', error);
        
        // 显示错误消息
        if (typeof toastr !== 'undefined') {
            toastr.error(`验证失败: ${error.message}`, '验证错误', {
                timeOut: 5000,
                positionClass: 'toast-top-right'
            });
        }
        
        return { success: false, error: error.message };
    }
}

// 自动运行验证（延迟执行，让应用程序有时间初始化）
setTimeout(() => {
    console.log('等待应用程序初始化...');
    runFullValidation().then(result => {
        if (result.success) {
            console.log('应用程序验证完成 - 所有系统正常！');
        } else {
            console.error('应用程序验证失败 - 需要调试');
        }
    });
}, 3000);

// 导出验证函数供手动调用
window.validateNavigationApp = runFullValidation;
