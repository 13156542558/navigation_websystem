/**
 * 车载导航系统 - 用户界面交互
 * 实现地图显示、缩放、用户交互和控件处理
 */

class NavigationUI {
    constructor(canvasId, graph, simulation) {
        this.canvas = document.getElementById(canvasId);
        this.ctx = this.canvas.getContext('2d');
        this.graph = graph;
        this.simulation = simulation;
        
        // 地图显示设置
        this.zoomLevel = 1.0;
        this.panX = 0;
        this.panY = 0;
        this.isDragging = false;
        this.lastMouseX = 0;
        this.lastMouseY = 0;
        
        // 显示选项
        this.showVertices = true;
        this.showEdges = true;
        this.showTraffic = true;
        this.showVehicles = true;
        this.showGrid = false;
        
        // 选择状态
        this.selectedVertex = null;
        this.startVertex = null;
        this.endVertex = null;
        this.currentPath = null;
        this.nearestVertices = [];
        
        // 初始化
        this.setupEventListeners();
        this.resizeCanvas();
        
        // 监听模拟更新
        if (this.simulation) {
            this.simulation.addEventListener('trafficUpdate', () => this.draw());
            this.simulation.addEventListener('vehicleUpdate', () => this.draw());
        }
    }

    /**
     * 设置事件监听器
     */
    setupEventListeners() {
        // 鼠标滚轮缩放
        this.canvas.addEventListener('wheel', (e) => {
            e.preventDefault();
            const zoomFactor = e.deltaY > 0 ? 0.9 : 1.1;
            this.zoomAt(e.offsetX, e.offsetY, zoomFactor);
            this.draw();
        });

        // 鼠标拖动平移
        this.canvas.addEventListener('mousedown', (e) => {
            this.isDragging = true;
            this.lastMouseX = e.offsetX;
            this.lastMouseY = e.offsetY;
            this.canvas.style.cursor = 'grabbing';
        });

        this.canvas.addEventListener('mousemove', (e) => {
            if (this.isDragging) {
                const dx = e.offsetX - this.lastMouseX;
                const dy = e.offsetY - this.lastMouseY;
                
                this.panX += dx / this.zoomLevel;
                this.panY += dy / this.zoomLevel;
                
                this.lastMouseX = e.offsetX;
                this.lastMouseY = e.offsetY;
                this.draw();
            }
        });

        this.canvas.addEventListener('mouseup', () => {
            this.isDragging = false;
            this.canvas.style.cursor = 'default';
        });

        this.canvas.addEventListener('mouseleave', () => {
            this.isDragging = false;
            this.canvas.style.cursor = 'default';
        });

        // 点击选择顶点
        this.canvas.addEventListener('click', (e) => {
            const canvasX = e.offsetX;
            const canvasY = e.offsetY;
            
            // 转换为世界坐标
            const worldX = (canvasX / this.zoomLevel) - this.panX;
            const worldY = (canvasY / this.zoomLevel) - this.panY;
            
            // 查找点击的顶点
            const clickedVertex = this.findVertexAt(worldX, worldY);
            
            if (clickedVertex) {
                this.handleVertexClick(clickedVertex);
            } else {
                this.selectedVertex = null;
                this.updateVertexInfo(null);
            }
            
            this.draw();
        });

        // 窗口大小调整
        window.addEventListener('resize', () => {
            this.resizeCanvas();
            this.draw();
        });
    }

    /**
     * 调整画布大小
     */
    resizeCanvas() {
        const container = this.canvas.parentElement;
        this.canvas.width = container.clientWidth;
        this.canvas.height = container.clientHeight;
        
        // 自动调整地图显示，使其占满画布并居中
        this.fitMapToCanvas();
        
        this.draw();
    }
    
    /**
     * 计算地图边界
     */
    calculateMapBounds() {
        const vertices = this.graph.getAllVertices();
        if (vertices.length === 0) {
            return { minX: 0, maxX: 1000, minY: 0, maxY: 800 };
        }
        
        let minX = Infinity, maxX = -Infinity;
        let minY = Infinity, maxY = -Infinity;
        
        for (const vertex of vertices) {
            minX = Math.min(minX, vertex.x);
            maxX = Math.max(maxX, vertex.x);
            minY = Math.min(minY, vertex.y);
            maxY = Math.max(maxY, vertex.y);
        }
        
        // 添加一些边距
        const margin = 20;
        return {
            minX: Math.max(0, minX - margin),
            maxX: Math.min(1000, maxX + margin),
            minY: Math.max(0, minY - margin),
            maxY: Math.min(800, maxY + margin)
        };
    }
    
    /**
     * 使地图适应画布大小并居中显示
     */
    fitMapToCanvas() {
        const bounds = this.calculateMapBounds();
        const mapWidth = bounds.maxX - bounds.minX;
        const mapHeight = bounds.maxY - bounds.minY;
        
        if (mapWidth === 0 || mapHeight === 0) return;
        
        // 计算合适的缩放级别，使地图占满画布的80%（留一些边距）
        const canvasWidth = this.canvas.width;
        const canvasHeight = this.canvas.height;
        
        const scaleX = (canvasWidth * 0.8) / mapWidth;
        const scaleY = (canvasHeight * 0.8) / mapHeight;
        
        // 选择较小的缩放比例以确保地图完全可见
        this.zoomLevel = Math.min(scaleX, scaleY, 10); // 限制最大缩放为10x
        this.zoomLevel = Math.max(this.zoomLevel, 0.1); // 限制最小缩放为0.1x
        
        // 计算平移值，使地图居中
        const centerX = (bounds.minX + bounds.maxX) / 2;
        const centerY = (bounds.minY + bounds.maxY) / 2;
        
        // 将地图中心点移动到画布中心
        this.panX = -centerX + (canvasWidth / 2) / this.zoomLevel;
        this.panY = -centerY + (canvasHeight / 2) / this.zoomLevel;
    }

    /**
     * 在指定点缩放（以鼠标指针为中心）
     */
    zoomAt(canvasX, canvasY, zoomFactor) {
        const oldZoom = this.zoomLevel;
        const oldPanX = this.panX;
        const oldPanY = this.panY;
        
        // 更新缩放级别
        this.zoomLevel *= zoomFactor;
        this.zoomLevel = Math.max(0.1, Math.min(10, this.zoomLevel)); // 限制缩放范围
        
        // 计算鼠标指针在世界坐标系中的位置
        const worldX = canvasX / oldZoom - oldPanX;
        const worldY = canvasY / oldZoom - oldPanY;
        
        // 调整平移，使缩放后鼠标指针仍然指向同一个世界坐标点
        // 公式: newPan = canvas / newZoom - world
        // 其中 world = canvas / oldZoom - oldPan
        // 所以: newPan = oldPan + canvas * (1/newZoom - 1/oldZoom)
        this.panX = oldPanX + canvasX * (1 / this.zoomLevel - 1 / oldZoom);
        this.panY = oldPanY + canvasY * (1 / this.zoomLevel - 1 / oldZoom);
        
        // 验证：缩放后，鼠标指针应该指向同一个世界坐标
        // const newWorldX = canvasX / this.zoomLevel - this.panX;
        // const newWorldY = canvasY / this.zoomLevel - this.panY;
        // console.log(`Zoom: ${oldZoom.toFixed(2)} -> ${this.zoomLevel.toFixed(2)}, World: (${worldX.toFixed(2)}, ${worldY.toFixed(2)}) -> (${newWorldX.toFixed(2)}, ${newWorldY.toFixed(2)})`);
    }

    /**
     * 查找指定位置的顶点
     */
    findVertexAt(worldX, worldY, radius = 10) {
        const vertices = this.graph.getAllVertices();
        
        for (const vertex of vertices) {
            const dx = vertex.x - worldX;
            const dy = vertex.y - worldY;
            const distance = Math.sqrt(dx * dx + dy * dy);
            
            if (distance < radius / this.zoomLevel) {
                return vertex;
            }
        }
        
        return null;
    }

    /**
     * 处理顶点点击
     */
    handleVertexClick(vertex) {
        this.selectedVertex = vertex;
        this.updateVertexInfo(vertex);
        
        // 触发自定义事件
        const event = new CustomEvent('vertexSelected', { detail: vertex });
        this.canvas.dispatchEvent(event);
    }

    /**
     * 更新顶点信息显示
     */
    updateVertexInfo(vertex) {
        const infoElement = document.getElementById('vertex-info');
        if (!infoElement) return;
        
        if (vertex) {
            infoElement.innerHTML = `
                <h4>地点信息</h4>
                <p><strong>名称：</strong>${vertex.name}</p>
                <p><strong>ID：</strong>${vertex.id}</p>
                <p><strong>坐标：</strong>(${vertex.x.toFixed(2)}, ${vertex.y.toFixed(2)})</p>
                <p><strong>连接数：</strong>${vertex.connections.length}</p>
                <div class="button-group">
                    <button class="btn-set-start" data-vertex-id="${vertex.id}">设为起点</button>
                    <button class="btn-set-end" data-vertex-id="${vertex.id}">设为终点</button>
                    <button class="btn-find-nearest" data-vertex-id="${vertex.id}">查找最近点</button>
                </div>
            `;
            
            // 添加按钮事件监听器
            setTimeout(() => {
                const startBtn = infoElement.querySelector('.btn-set-start');
                const endBtn = infoElement.querySelector('.btn-set-end');
                const nearestBtn = infoElement.querySelector('.btn-find-nearest');
                
                if (startBtn) {
                    startBtn.addEventListener('click', () => this.setStartVertex(vertex.id));
                }
                if (endBtn) {
                    endBtn.addEventListener('click', () => this.setEndVertex(vertex.id));
                }
                if (nearestBtn) {
                    nearestBtn.addEventListener('click', () => this.findNearestVertices(vertex.x, vertex.y));
                }
            }, 0);
        } else {
            infoElement.innerHTML = '<p>点击地图上的地点查看详细信息</p>';
        }
    }

    /**
     * 设置起点
     */
    setStartVertex(vertexId) {
        this.startVertex = vertexId;
        this.updatePathSelection();
        
        // 显示通知
        this.showNotification(`已设置起点：地点${vertexId + 1}`);
    }

    /**
     * 设置终点
     */
    setEndVertex(vertexId) {
        this.endVertex = vertexId;
        this.updatePathSelection();
        
        // 显示通知
        this.showNotification(`已设置终点：地点${vertexId + 1}`);
    }

    /**
     * 更新路径选择
     */
    updatePathSelection() {
        if (this.startVertex !== null && this.endVertex !== null) {
            // 计算最短路径（不考虑交通）
            const pathWithoutTraffic = this.graph.findShortestPath(this.startVertex, this.endVertex, false);
            
            // 计算最短路径（考虑交通）
            const pathWithTraffic = this.graph.findShortestPath(this.startVertex, this.endVertex, true);
            
            this.currentPath = {
                withoutTraffic: pathWithoutTraffic,
                withTraffic: pathWithTraffic
            };
            
            // 更新路径信息显示
            this.updatePathInfo();
            
            // 触发路径更新事件
            const event = new CustomEvent('pathUpdated', { 
                detail: {
                    start: this.startVertex,
                    end: this.endVertex,
                    pathWithoutTraffic: pathWithoutTraffic,
                    pathWithTraffic: pathWithTraffic
                }
            });
            this.canvas.dispatchEvent(event);
        }
    }

    /**
     * 更新路径信息显示
     */
    updatePathInfo() {
        const infoElement = document.getElementById('path-info');
        if (!infoElement || !this.currentPath) return;
        
        const without = this.currentPath.withoutTraffic;
        const withTraffic = this.currentPath.withTraffic;
        
        infoElement.innerHTML = `
            <h4>路径规划</h4>
            <p><strong>起点：</strong>地点${this.startVertex + 1}</p>
            <p><strong>终点：</strong>地点${this.endVertex + 1}</p>
            <div class="path-comparison">
                <div class="path-option">
                    <h5>最短距离路径</h5>
                    <p><strong>距离：</strong>${without.distance.toFixed(2)}</p>
                    <p><strong>预计时间：</strong>${without.time.toFixed(2)}秒</p>
                    <p><strong>节点数：</strong>${without.path.length}</p>
                </div>
                <div class="path-option">
                    <h5>最短时间路径（考虑路况）</h5>
                    <p><strong>距离：</strong>${withTraffic.distance.toFixed(2)}</p>
                    <p><strong>预计时间：</strong>${withTraffic.time.toFixed(2)}秒</p>
                    <p><strong>节点数：</strong>${withTraffic.path.length}</p>
                    <p><strong>时间节省：</strong>${(without.time - withTraffic.time).toFixed(2)}秒</p>
                </div>
            </div>
        `;
    }

    /**
     * 查找最近的点
     */
    findNearestVertices(x, y, k = 100) {
        this.nearestVertices = this.graph.findNearestVertices(x, y, k);
        this.draw();
        
        // 更新最近点信息
        this.updateNearestVerticesInfo();
        
        // 显示通知
        this.showNotification(`已找到 ${k} 个最近地点`);
    }

    /**
     * 更新最近点信息
     */
    updateNearestVerticesInfo() {
        const infoElement = document.getElementById('nearest-info');
        if (!infoElement) return;
        
        if (this.nearestVertices.length > 0) {
            const vertices = this.nearestVertices.slice(0, 10).map(id => 
                this.graph.getVertex(id)
            );
            
            let html = `<h4>最近地点 (显示前10个)</h4>`;
            vertices.forEach((vertex, index) => {
                html += `
                    <div class="nearest-item">
                        <span class="nearest-rank">${index + 1}</span>
                        <span class="nearest-name">${vertex.name}</span>
                        <span class="nearest-coords">(${vertex.x.toFixed(1)}, ${vertex.y.toFixed(1)})</span>
                    </div>
                `;
            });
            
            if (this.nearestVertices.length > 10) {
                html += `<p>... 还有 ${this.nearestVertices.length - 10} 个地点</p>`;
            }
            
            infoElement.innerHTML = html;
        } else {
            infoElement.innerHTML = '<p>未找到最近地点</p>';
        }
    }

    /**
     * 显示通知
     */
    showNotification(message, duration = 3000) {
        const notification = document.getElementById('notification');
        if (!notification) return;
        
        notification.textContent = message;
        notification.classList.add('show');
        
        setTimeout(() => {
            notification.classList.remove('show');
        }, duration);
    }

    /**
     * 绘制地图
     */
    draw() {
        // 清除画布
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        // 保存当前状态
        this.ctx.save();
        
        // 应用变换（缩放和平移）
        this.ctx.translate(this.panX * this.zoomLevel, this.panY * this.zoomLevel);
        this.ctx.scale(this.zoomLevel, this.zoomLevel);
        
        // 绘制网格
        if (this.showGrid) {
            this.drawGrid();
        }
        
        // 绘制边
        if (this.showEdges) {
            this.drawEdges();
        }
        
        // 绘制顶点
        if (this.showVertices) {
            this.drawVertices();
        }
        
        // 绘制当前路径
        if (this.currentPath) {
            this.drawPath();
        }
        
        // 绘制最近点
        if (this.nearestVertices.length > 0) {
            this.drawNearestVertices();
        }
        
        // 绘制车辆
        if (this.showVehicles && this.simulation) {
            this.drawVehicles();
        }
        
        // 恢复状态
        this.ctx.restore();
        
        // 绘制缩放级别
        this.drawZoomLevel();
    }

    /**
     * 绘制网格
     */
    drawGrid() {
        this.ctx.strokeStyle = 'rgba(200, 200, 200, 0.3)';
        this.ctx.lineWidth = 1;
        
        const gridSize = 50;
        const width = 1000;
        const height = 800;
        
        // 垂直线
        for (let x = 0; x <= width; x += gridSize) {
            this.ctx.beginPath();
            this.ctx.moveTo(x, 0);
            this.ctx.lineTo(x, height);
            this.ctx.stroke();
        }
        
        // 水平线
        for (let y = 0; y <= height; y += gridSize) {
            this.ctx.beginPath();
            this.ctx.moveTo(0, y);
            this.ctx.lineTo(width, y);
            this.ctx.stroke();
        }
    }

    /**
     * 绘制边
     */
    drawEdges() {
        const edges = this.simulation ? 
            this.simulation.getAllEdgesWithTraffic() : 
            this.graph.getAllEdges();
        
        for (const edge of edges) {
            const fromVertex = this.graph.getVertex(edge.from);
            const toVertex = this.graph.getVertex(edge.to);
            
            if (!fromVertex || !toVertex) continue;
            
            // 设置边颜色
            if (this.showTraffic && edge.trafficColor) {
                this.ctx.strokeStyle = edge.trafficColor;
            } else {
                this.ctx.strokeStyle = 'rgba(100, 100, 100, 0.5)';
            }
            
            this.ctx.lineWidth = 1;
            
            // 绘制边
            this.ctx.beginPath();
            this.ctx.moveTo(fromVertex.x, fromVertex.y);
            this.ctx.lineTo(toVertex.x, toVertex.y);
            this.ctx.stroke();
            
            // 绘制流量指示器（如果显示交通状况）
            if (this.showTraffic) {
                const midX = (fromVertex.x + toVertex.x) / 2;
                const midY = (fromVertex.y + toVertex.y) / 2;
                
                const utilization = edge.currentFlow / edge.capacity;
                const radius = 2 + utilization * 3;
                
                this.ctx.fillStyle = edge.trafficColor || 'rgba(100, 100, 100, 0.7)';
                this.ctx.beginPath();
                this.ctx.arc(midX, midY, radius, 0, Math.PI * 2);
                this.ctx.fill();
            }
        }
    }

    /**
     * 绘制顶点
     */
    drawVertices() {
        const vertices = this.graph.getAllVertices();
        
        for (const vertex of vertices) {
            // 设置顶点颜色
            let color = 'rgba(70, 130, 180, 0.8)'; // 默认蓝色
            let radius = 3;
            
            if (vertex.id === this.selectedVertex?.id) {
                color = 'rgba(255, 215, 0, 1)'; // 金色：选中的顶点
                radius = 5;
            } else if (vertex.id === this.startVertex) {
                color = 'rgba(50, 205, 50, 1)'; // 绿色：起点
                radius = 5;
            } else if (vertex.id === this.endVertex) {
                color = 'rgba(220, 20, 60, 1)'; // 红色：终点
                radius = 5;
            } else if (this.nearestVertices.includes(vertex.id)) {
                color = 'rgba(255, 165, 0, 0.8)'; // 橙色：最近点
                radius = 4;
            }
            
            // 绘制顶点
            this.ctx.fillStyle = color;
            this.ctx.beginPath();
            this.ctx.arc(vertex.x, vertex.y, radius, 0, Math.PI * 2);
            this.ctx.fill();
            
            // 绘制顶点标签（仅在放大时显示）
            if (this.zoomLevel > 2) {
                this.ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
                this.ctx.font = '10px Arial';
                this.ctx.textAlign = 'center';
                this.ctx.textBaseline = 'bottom';
                this.ctx.fillText(vertex.name, vertex.x, vertex.y - radius - 2);
            }
        }
    }

    /**
     * 绘制路径
     */
    drawPath() {
        if (!this.currentPath) return;
        
        // 绘制不考虑交通的路径
        if (this.currentPath.withoutTraffic && this.currentPath.withoutTraffic.path.length > 0) {
            this.drawSinglePath(this.currentPath.withoutTraffic.path, 'rgba(50, 205, 50, 0.7)', 3);
        }
        
        // 绘制考虑交通的路径
        if (this.currentPath.withTraffic && this.currentPath.withTraffic.path.length > 0) {
            this.drawSinglePath(this.currentPath.withTraffic.path, 'rgba(30, 144, 255, 0.7)', 3);
        }
    }

    /**
     * 绘制单条路径
     */
    drawSinglePath(path, color, lineWidth) {
        if (path.length < 2) return;
        
        this.ctx.strokeStyle = color;
        this.ctx.lineWidth = lineWidth;
        this.ctx.lineCap = 'round';
        this.ctx.lineJoin = 'round';
        
        this.ctx.beginPath();
        
        // 移动到第一个顶点
        const firstVertex = this.graph.getVertex(path[0]);
        if (firstVertex) {
            this.ctx.moveTo(firstVertex.x, firstVertex.y);
        }
        
        // 绘制路径
        for (let i = 1; i < path.length; i++) {
            const vertex = this.graph.getVertex(path[i]);
            if (vertex) {
                this.ctx.lineTo(vertex.x, vertex.y);
            }
        }
        
        this.ctx.stroke();
        
        // 绘制路径起点和终点标记
        if (path.length > 0) {
            const startVertex = this.graph.getVertex(path[0]);
            const endVertex = this.graph.getVertex(path[path.length - 1]);
            
            if (startVertex) {
                this.ctx.fillStyle = color;
                this.ctx.beginPath();
                this.ctx.arc(startVertex.x, startVertex.y, 6, 0, Math.PI * 2);
                this.ctx.fill();
                this.ctx.strokeStyle = 'white';
                this.ctx.lineWidth = 1;
                this.ctx.stroke();
            }
            
            if (endVertex) {
                this.ctx.fillStyle = color;
                this.ctx.beginPath();
                this.ctx.arc(endVertex.x, endVertex.y, 6, 0, Math.PI * 2);
                this.ctx.fill();
                this.ctx.strokeStyle = 'white';
                this.ctx.lineWidth = 1;
                this.ctx.stroke();
            }
        }
    }

    /**
     * 绘制最近点
     */
    drawNearestVertices() {
        if (this.nearestVertices.length === 0) return;
        
        this.ctx.fillStyle = 'rgba(255, 165, 0, 0.3)';
        
        for (const vertexId of this.nearestVertices) {
            const vertex = this.graph.getVertex(vertexId);
            if (vertex) {
                this.ctx.beginPath();
                this.ctx.arc(vertex.x, vertex.y, 8, 0, Math.PI * 2);
                this.ctx.fill();
            }
        }
    }

    /**
     * 绘制车辆
     */
    drawVehicles() {
        if (!this.simulation) return;
        
        const vehicles = this.simulation.getVehicles();
        
        for (const vehicle of vehicles) {
            const currentVertex = this.graph.getVertex(vehicle.currentVertex);
            const nextVertex = this.graph.getVertex(vehicle.nextVertex);
            
            if (!currentVertex || !nextVertex) continue;
            
            // 计算车辆在边上的位置
            const progress = vehicle.progress;
            const x = currentVertex.x + (nextVertex.x - currentVertex.x) * progress;
            const y = currentVertex.y + (nextVertex.y - currentVertex.y) * progress;
            
            // 设置车辆颜色
            let color;
            switch (vehicle.status) {
                case 'moving':
                    color = 'rgba(30, 144, 255, 0.9)'; // 蓝色：行驶中
                    break;
                case 'waiting':
                    color = 'rgba(255, 165, 0, 0.9)'; // 橙色：等待中
                    break;
                case 'arrived':
                    color = 'rgba(50, 205, 50, 0.9)'; // 绿色：已到达
                    break;
                default:
                    color = 'rgba(100, 100, 100, 0.9)';
            }
            
            // 绘制车辆
            this.ctx.fillStyle = color;
            this.ctx.beginPath();
            this.ctx.arc(x, y, 2, 0, Math.PI * 2);
            this.ctx.fill();
            
            // 绘制车辆方向指示器
            if (vehicle.status === 'moving') {
                const angle = Math.atan2(nextVertex.y - currentVertex.y, nextVertex.x - currentVertex.x);
                const arrowLength = 4;
                const arrowX = x + Math.cos(angle) * arrowLength;
                const arrowY = y + Math.sin(angle) * arrowLength;
                
                this.ctx.strokeStyle = 'white';
                this.ctx.lineWidth = 1;
                this.ctx.beginPath();
                this.ctx.moveTo(x, y);
                this.ctx.lineTo(arrowX, arrowY);
                this.ctx.stroke();
            }
        }
    }

    /**
     * 绘制缩放级别
     */
    drawZoomLevel() {
        this.ctx.save();
        this.ctx.resetTransform();
        
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        this.ctx.font = '12px Arial';
        this.ctx.textAlign = 'right';
        this.ctx.textBaseline = 'top';
        
        const zoomText = `缩放: ${this.zoomLevel.toFixed(2)}x`;
        this.ctx.fillText(zoomText, this.canvas.width - 10, 10);
        
        this.ctx.restore();
    }
}

// 导出类
if (typeof module !== 'undefined' && module.exports) {
    module.exports = NavigationUI;
}
