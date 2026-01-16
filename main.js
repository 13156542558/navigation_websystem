/**
 * 车载导航系统 - 主应用程序
 * 整合所有模块并初始化应用程序
 */

// 等待DOM加载完成
document.addEventListener('DOMContentLoaded', () => {
    console.log('车载导航系统正在启动...');
    
    // 初始化应用程序
    const app = new CarNavigationApp();
    app.initialize();
    
    // 使应用程序实例在全局可用（用于验证和调试）
    window.app = app;
});

/**
 * 车载导航应用程序类
 */
class CarNavigationApp {
    constructor() {
        this.graph = null;
        this.simulation = null;
        this.ui = null;
        this.isInitialized = false;
        this.simulationRunning = false;
    }

    /**
     * 初始化应用程序
     */
    initialize() {
        try {
            // 1. 创建图实例并生成随机图
            console.log('正在生成随机图...');
            this.showNotification('正在生成地图数据...', 5000);
            this.graph = new Graph();
            this.graph.generateRandomGraph(1000, 4); // 初始使用1000个顶点以便快速显示
            
            // 2. 创建交通模拟实例
            console.log('正在初始化交通模拟...');
            this.simulation = new TrafficSimulation(this.graph);
            
            // 3. 创建用户界面实例
            console.log('正在初始化用户界面...');
            this.ui = new NavigationUI('navigation-canvas', this.graph, this.simulation);
            
            // 4. 设置UI控件
            this.setupControls();
            
            // 5. 初始绘制
            this.ui.draw();
            
            // 6. 更新统计信息
            this.updateStats();
            
            // 7. 更新系统状态
            this.updateSystemStatus();
            
            this.isInitialized = true;
            console.log('车载导航系统启动完成！');
            
            // 显示欢迎消息
            this.showNotification('车载导航系统已启动！点击地图上的地点查看详细信息。');
            
            // 添加生成更多顶点的选项
            setTimeout(() => {
                this.addGenerateMoreVerticesOption();
            }, 1000);
            
            // 自动启动交通模拟，使边的颜色能够定期更新
            setTimeout(() => {
                if (this.simulation && !this.simulationRunning) {
                    this.simulation.start();
                    this.simulationRunning = true;
                    document.getElementById('toggle-simulation').innerHTML = '<i class="fas fa-pause"></i> 停止模拟';
                    this.showNotification('交通模拟已自动启动，边的颜色将根据车流量变化定期更新');
                }
            }, 2000);
            
        } catch (error) {
            console.error('应用程序初始化失败:', error);
            this.showNotification('应用程序初始化失败，请刷新页面重试。', 5000);
        }
    }

    /**
     * 设置UI控件
     */
    setupControls() {
        // 显示/隐藏选项
        document.getElementById('show-vertices')?.addEventListener('change', (e) => {
            this.ui.showVertices = e.target.checked;
            this.ui.draw();
        });
        
        document.getElementById('show-edges')?.addEventListener('change', (e) => {
            this.ui.showEdges = e.target.checked;
            this.ui.draw();
        });
        
        document.getElementById('show-traffic')?.addEventListener('change', (e) => {
            this.ui.showTraffic = e.target.checked;
            this.ui.draw();
        });

        // 模拟控制
        document.getElementById('toggle-simulation')?.addEventListener('click', () => {
            if (this.simulationRunning) {
                this.simulation.stop();
                this.simulationRunning = false;
                document.getElementById('toggle-simulation').innerHTML = '<i class="fas fa-play"></i> 开始模拟';
                this.showNotification('交通模拟已停止');
            } else {
                this.simulation.start();
                this.simulationRunning = true;
                document.getElementById('toggle-simulation').innerHTML = '<i class="fas fa-pause"></i> 停止模拟';
                this.showNotification('交通模拟已启动');
            }
        });

        // 缩放控制
        const zoomSlider = document.getElementById('zoom-level');
        const zoomValue = document.getElementById('zoom-value');
        
        if (zoomSlider && zoomValue) {
            zoomSlider.addEventListener('input', (e) => {
                const zoom = parseFloat(e.target.value);
                this.ui.zoomLevel = zoom / 2; // 调整缩放比例
                zoomValue.textContent = `${zoom}x`;
                this.ui.draw();
            });
        }

        // 显示密度控制
        document.getElementById('display-density')?.addEventListener('change', (e) => {
            const density = e.target.value;
            // 根据密度调整显示设置
            switch(density) {
                case 'high':
                    this.ui.showVertices = true;
                    this.ui.showEdges = true;
                    document.getElementById('show-vertices').checked = true;
                    document.getElementById('show-edges').checked = true;
                    break;
                case 'medium':
                    this.ui.showVertices = true;
                    this.ui.showEdges = false;
                    document.getElementById('show-vertices').checked = true;
                    document.getElementById('show-edges').checked = false;
                    break;
                case 'low':
                    this.ui.showVertices = false;
                    this.ui.showEdges = false;
                    document.getElementById('show-vertices').checked = false;
                    document.getElementById('show-edges').checked = false;
                    break;
            }
            this.ui.draw();
        });

        // 查找最近点
        document.getElementById('find-nearby')?.addEventListener('click', () => {
            const xInput = document.getElementById('search-x');
            const yInput = document.getElementById('search-y');
            
            if (xInput && yInput) {
                const x = parseFloat(xInput.value) || Math.floor(Math.random() * 32767);
                const y = parseFloat(yInput.value) || Math.floor(Math.random() * 32767);
                
                // 如果没有输入坐标，使用随机坐标
                if (!xInput.value) xInput.value = x;
                if (!yInput.value) yInput.value = y;
                
                this.ui.findNearestVertices(x, y, 100);
                this.showNotification(`正在查找距离(${x}, ${y})最近的100个地点...`);
                
                // 更新结果列表
                this.updateNearbyResults(x, y);
            }
        });

        // 路径规划 - 距离最短
        document.getElementById('calculate-distance')?.addEventListener('click', () => {
            const startInput = document.getElementById('start-point');
            const endInput = document.getElementById('end-point');
            
            if (startInput && endInput) {
                const start = parseInt(startInput.value) - 1; // 转换为0-based索引
                const end = parseInt(endInput.value) - 1;
                
                if (isNaN(start) || isNaN(end) || start < 0 || start >= 10000 || end < 0 || end >= 10000) {
                    this.showNotification('请输入有效的起点和终点编号（1-10000）', 3000);
                    return;
                }
                
                this.ui.setStartVertex(start);
                this.ui.setEndVertex(end);
                this.showNotification(`正在计算地点${start + 1}到地点${end + 1}的最短距离路径...`);
            }
        });

        // 路径规划 - 时间最短
        document.getElementById('calculate-time')?.addEventListener('click', () => {
            const startInput = document.getElementById('start-point');
            const endInput = document.getElementById('end-point');
            
            if (startInput && endInput) {
                const start = parseInt(startInput.value) - 1; // 转换为0-based索引
                const end = parseInt(endInput.value) - 1;
                
                if (isNaN(start) || isNaN(end) || start < 0 || start >= 10000 || end < 0 || end >= 10000) {
                    this.showNotification('请输入有效的起点和终点编号（1-10000）', 3000);
                    return;
                }
                
                // 设置起点和终点，UI会自动计算两种路径
                this.ui.setStartVertex(start);
                this.ui.setEndVertex(end);
                this.showNotification(`正在计算地点${start + 1}到地点${end + 1}的最短时间路径...`);
            }
        });

        // 地图控制按钮
        document.getElementById('zoom-in')?.addEventListener('click', () => {
            this.ui.zoomAt(this.ui.canvas.width/2, this.ui.canvas.height/2, 1.2);
            this.ui.draw();
            this.updateMapCoordinates();
        });
        
        document.getElementById('zoom-out')?.addEventListener('click', () => {
            this.ui.zoomAt(this.ui.canvas.width/2, this.ui.canvas.height/2, 0.8);
            this.ui.draw();
            this.updateMapCoordinates();
        });
        
        document.getElementById('reset-view')?.addEventListener('click', () => {
            this.ui.zoomLevel = 1.0;
            this.ui.panX = 0;
            this.ui.panY = 0;
            this.ui.draw();
            this.updateMapCoordinates();
        });
        
        document.getElementById('fullscreen')?.addEventListener('click', () => {
            const container = document.querySelector('.map-container');
            if (!document.fullscreenElement) {
                container.requestFullscreen().catch(err => {
                    console.error(`全屏请求失败: ${err.message}`);
                });
            } else {
                document.exitFullscreen();
            }
        });

        // 车流强度控制
        const trafficSlider = document.getElementById('traffic-intensity');
        const trafficValue = document.getElementById('traffic-value');
        
        if (trafficSlider && trafficValue) {
            trafficSlider.addEventListener('input', (e) => {
                const intensity = parseInt(e.target.value);
                let intensityText = '';
                
                switch(intensity) {
                    case 1:
                    case 2:
                        intensityText = '很低';
                        break;
                    case 3:
                    case 4:
                        intensityText = '较低';
                        break;
                    case 5:
                    case 6:
                        intensityText = '中等';
                        break;
                    case 7:
                    case 8:
                        intensityText = '较高';
                        break;
                    case 9:
                    case 10:
                        intensityText = '很高';
                        break;
                }
                
                trafficValue.textContent = intensityText;
                this.simulation.setTrafficIntensity(intensity / 10);
            });
        }

        // 车流模式按钮
        document.getElementById('peak-traffic')?.addEventListener('click', () => {
            document.getElementById('traffic-intensity').value = 9;
            document.getElementById('traffic-value').textContent = '很高';
            this.simulation.setTrafficIntensity(0.9);
            this.showNotification('已切换到高峰模式');
        });
        
        document.getElementById('normal-traffic')?.addEventListener('click', () => {
            document.getElementById('traffic-intensity').value = 5;
            document.getElementById('traffic-value').textContent = '中等';
            this.simulation.setTrafficIntensity(0.5);
            this.showNotification('已切换到正常模式');
        });
        
        document.getElementById('low-traffic')?.addEventListener('click', () => {
            document.getElementById('traffic-intensity').value = 2;
            document.getElementById('traffic-value').textContent = '很低';
            this.simulation.setTrafficIntensity(0.2);
            this.showNotification('已切换到低峰模式');
        });

        // 定期更新统计信息
        setInterval(() => {
            this.updateStats();
            this.updateSystemStatus();
            this.updateCurrentTime();
        }, 2000);
        
        // 初始更新
        this.updateCurrentTime();
    }

    /**
     * 更新附近点结果
     */
    updateNearbyResults(x, y) {
        const resultsElement = document.getElementById('nearby-results');
        if (!resultsElement || !this.ui.nearestVertices || this.ui.nearestVertices.length === 0) return;
        
        let html = '';
        const vertices = this.ui.nearestVertices.slice(0, 5).map(id => this.graph.getVertex(id));
        
        vertices.forEach((vertex, index) => {
            const distance = Math.sqrt(Math.pow(vertex.x - x, 2) + Math.pow(vertex.y - y, 2));
            html += `
                <div class="result-item">
                    <div class="result-rank">${index + 1}</div>
                    <div class="result-info">
                        <div class="result-name">${vertex.name}</div>
                        <div class="result-distance">距离: ${distance.toFixed(2)}</div>
                    </div>
                </div>
            `;
        });
        
        if (this.ui.nearestVertices.length > 5) {
            html += `<div class="result-more">... 还有 ${this.ui.nearestVertices.length - 5} 个地点</div>`;
        }
        
        resultsElement.innerHTML = html;
    }

    /**
     * 更新统计信息
     */
    updateStats() {
        if (!this.simulation) return;
        
        const stats = this.simulation.getTrafficStats();
        
        // 更新交通统计
        const avgTrafficRatio = document.getElementById('avg-traffic-ratio');
        const congestedRoads = document.getElementById('congested-roads');
        const clearRoads = document.getElementById('clear-roads');
        
        if (avgTrafficRatio) avgTrafficRatio.textContent = stats.utilizationRate + '%';
        if (congestedRoads) congestedRoads.textContent = stats.congestedEdges;
        if (clearRoads) clearRoads.textContent = stats.totalEdges - stats.congestedEdges;
        
        // 更新路径信息（如果有当前路径）
        if (this.ui.currentPath) {
            const without = this.ui.currentPath.withoutTraffic;
            const withTraffic = this.ui.currentPath.withTraffic;
            
            const routeDistance = document.getElementById('route-distance');
            const routeTime = document.getElementById('route-time');
            const routePoints = document.getElementById('route-points');
            
            if (routeDistance) routeDistance.textContent = without.distance.toFixed(2);
            if (routeTime) routeTime.textContent = withTraffic.time.toFixed(2) + '秒';
            if (routePoints) routePoints.textContent = withTraffic.path.length;
            
            // 更新路径详情列表
            this.updatePathDetails(withTraffic.path);
        }
        
        // 更新附近服务设施（模拟数据）
        this.updateFacilities();
    }

    /**
     * 更新路径详情
     */
    updatePathDetails(path) {
        const detailsList = document.getElementById('path-details-list');
        if (!detailsList || !path || path.length === 0) return;
        
        let html = '';
        const maxDisplay = 10;
        const displayPath = path.length > maxDisplay ? 
            [...path.slice(0, 5), '...', ...path.slice(-5)] : 
            path;
        
        let totalDistance = 0;
        
        for (let i = 0; i < displayPath.length; i++) {
            if (displayPath[i] === '...') {
                html += `<div class="path-item ellipsis">...</div>`;
                continue;
            }
            
            const vertexId = displayPath[i];
            const vertex = this.graph.getVertex(vertexId);
            if (!vertex) continue;
            
            let distance = 0;
            if (i > 0 && displayPath[i-1] !== '...' && i < path.length) {
                const prevVertexId = path[path.indexOf(vertexId) - 1];
                if (prevVertexId !== undefined) {
                    const prevVertex = this.graph.getVertex(prevVertexId);
                    if (prevVertex) {
                        distance = Math.sqrt(
                            Math.pow(vertex.x - prevVertex.x, 2) + 
                            Math.pow(vertex.y - prevVertex.y, 2)
                        );
                        totalDistance += distance;
                    }
                }
            }
            
            html += `
                <div class="path-item">
                    <span class="path-id">${vertexId + 1}</span>
                    <span class="path-coords">(${vertex.x.toFixed(0)}, ${vertex.y.toFixed(0)})</span>
                    <span class="path-distance">${distance > 0 ? distance.toFixed(2) : '-'}</span>
                </div>
            `;
        }
        
        // 添加总计行
        if (this.ui.currentPath?.withTraffic) {
            html += `
                <div class="path-total">
                    <span>总计</span>
                    <span></span>
                    <span>${this.ui.currentPath.withTraffic.distance.toFixed(2)}</span>
                </div>
            `;
        }
        
        detailsList.innerHTML = html;
    }

    /**
     * 更新附近服务设施
     */
    updateFacilities() {
        // 模拟查找最近的服务设施
        if (this.ui.selectedVertex) {
            const vertex = this.ui.selectedVertex;
            
            // 模拟餐馆（随机距离）
            const restaurantDist = Math.floor(Math.random() * 500) + 100;
            const nearestRestaurant = document.getElementById('nearest-restaurant');
            if (nearestRestaurant) nearestRestaurant.textContent = `${restaurantDist}米`;
            
            // 模拟加油站（随机距离）
            const gasStationDist = Math.floor(Math.random() * 800) + 200;
            const nearestGasStation = document.getElementById('nearest-gas-station');
            if (nearestGasStation) nearestGasStation.textContent = `${gasStationDist}米`;
        }
    }

    /**
     * 更新系统状态
     */
    updateSystemStatus() {
        if (!this.graph) return;
        
        // 更新总边数
        const edges = this.graph.getAllEdges();
        const totalEdgesElement = document.getElementById('total-edges');
        if (totalEdgesElement) totalEdgesElement.textContent = edges.length.toLocaleString();
        
        // 更新模拟时间
        if (this.simulationRunning) {
            const timeElement = document.getElementById('simulation-time');
            if (timeElement) {
                const now = new Date();
                const timeStr = now.toTimeString().split(' ')[0];
                timeElement.textContent = timeStr;
            }
        }
    }

    /**
     * 更新地图坐标显示
     */
    updateMapCoordinates() {
        const coordsElement = document.getElementById('map-coords');
        const zoomElement = document.getElementById('map-zoom');
        
        if (coordsElement) {
            // 显示当前视图中心坐标
            const centerX = (-this.ui.panX + this.ui.canvas.width / (2 * this.ui.zoomLevel)).toFixed(0);
            const centerY = (-this.ui.panY + this.ui.canvas.height / (2 * this.ui.zoomLevel)).toFixed(0);
            coordsElement.textContent = `(${centerX}, ${centerY})`;
        }
        
        if (zoomElement) {
            zoomElement.textContent = `${this.ui.zoomLevel.toFixed(2)}x`;
        }
    }

    /**
     * 更新当前时间
     */
    updateCurrentTime() {
        const now = new Date();
        const timeStr = now.toLocaleString('zh-CN', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: false
        });
        
        const currentTimeElement = document.getElementById('current-time');
        if (currentTimeElement) {
            currentTimeElement.textContent = timeStr;
        }
    }

    /**
     * 添加生成更多顶点的选项
     */
    addGenerateMoreVerticesOption() {
        const controlsPanel = document.getElementById('controls-panel');
        if (!controlsPanel) return;
        
        const generateButton = document.createElement('button');
        generateButton.id = 'generate-more-vertices';
        generateButton.className = 'btn btn-secondary';
        generateButton.innerHTML = '<i class="fas fa-plus-circle"></i> 生成更多顶点 (10000)';
        generateButton.style.marginTop = '10px';
        generateButton.style.width = '100%';
        
        generateButton.addEventListener('click', () => {
            this.generateMoreVertices();
        });
        
        controlsPanel.appendChild(generateButton);
    }

    /**
     * 生成更多顶点
     */
    generateMoreVertices() {
        if (!this.graph || !this.ui) return;
        
        const button = document.getElementById('generate-more-vertices');
        if (button) {
            button.disabled = true;
            button.innerHTML = '<i class="fas fa-spinner fa-spin"></i> 正在生成...';
        }
        
        this.showNotification('正在生成10000个顶点，请稍候...', 10000);
        
        // 在后台生成更多顶点
        setTimeout(() => {
            try {
                console.log('正在生成更多顶点...');
                this.graph.generateRandomGraph(10000, 4);
                this.ui.draw();
                
                this.showNotification('已成功生成10000个顶点！');
                
                if (button) {
                    button.innerHTML = '<i class="fas fa-check-circle"></i> 已生成10000个顶点';
                    setTimeout(() => {
                        button.remove();
                    }, 3000);
                }
                
                // 更新统计信息
                this.updateSystemStatus();
                
            } catch (error) {
                console.error('生成更多顶点失败:', error);
                this.showNotification('生成顶点失败，请重试', 5000);
                
                if (button) {
                    button.disabled = false;
                    button.innerHTML = '<i class="fas fa-plus-circle"></i> 生成更多顶点 (10000)';
                }
            }
        }, 100);
    }

    /**
     * 显示通知
     */
    showNotification(message, duration = 3000) {
        try {
            // 使用toastr库显示通知
            if (typeof toastr !== 'undefined' && toastr && toastr.info) {
                toastr.info(message, '', {
                    timeOut: duration,
                    positionClass: 'toast-top-right'
                });
            } else {
                // 后备方案：使用console.log
                console.log('通知:', message);
            }
        } catch (error) {
            // 如果toastr调用失败，使用后备方案
            console.log('通知:', message);
            console.warn('toastr通知失败:', error.message);
        }
    }
}

// 导出应用程序类（如果使用模块系统）
if (typeof module !== 'undefined' && module.exports) {
    module.exports = CarNavigationApp;
}
