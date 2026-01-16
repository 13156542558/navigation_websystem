/**
 * 车载导航系统 - 车流模拟系统
 * 实现实时车流模拟、交通状况更新和车辆行驶模拟
 */

class TrafficSimulation {
    constructor(graph) {
        this.graph = graph;
        this.vehicles = [];
        this.simulationInterval = null;
        this.updateInterval = 1000; // 更新间隔（毫秒）
        this.isRunning = false;
        this.simulationSpeed = 1.0; // 模拟速度倍数
        this.trafficIntensity = 0.5; // 车流强度 (0.1-1.0)
        this.eventListeners = {
            'trafficUpdate': [],
            'vehicleUpdate': [],
            'simulationStart': [],
            'simulationStop': []
        };
    }

    /**
     * 启动模拟
     */
    start() {
        if (this.isRunning) return;
        
        console.log('启动车流模拟...');
        this.isRunning = true;
        
        // 创建初始车辆
        this.createInitialVehicles(50);
        
        // 启动模拟循环
        this.simulationInterval = setInterval(() => {
            this.updateSimulation();
        }, this.updateInterval / this.simulationSpeed);
        
        this.triggerEvent('simulationStart', { timestamp: Date.now() });
    }

    /**
     * 停止模拟
     */
    stop() {
        if (!this.isRunning) return;
        
        console.log('停止车流模拟...');
        this.isRunning = false;
        
        if (this.simulationInterval) {
            clearInterval(this.simulationInterval);
            this.simulationInterval = null;
        }
        
        this.triggerEvent('simulationStop', { timestamp: Date.now() });
    }

    /**
     * 设置模拟速度
     */
    setSimulationSpeed(speed) {
        this.simulationSpeed = Math.max(0.1, Math.min(10, speed)); // 限制在0.1-10倍
        
        if (this.isRunning && this.simulationInterval) {
            clearInterval(this.simulationInterval);
            this.simulationInterval = setInterval(() => {
                this.updateSimulation();
            }, this.updateInterval / this.simulationSpeed);
        }
    }

    /**
     * 设置车流强度
     * @param {number} intensity - 车流强度 (0.1-1.0)
     */
    setTrafficIntensity(intensity) {
        this.trafficIntensity = Math.max(0.1, Math.min(1.0, intensity));
        console.log(`车流强度设置为: ${this.trafficIntensity}`);
        
        // 根据强度调整模拟参数
        this.adjustSimulationParameters();
        
        // 触发强度更新事件
        this.triggerEvent('trafficUpdate', {
            timestamp: Date.now(),
            intensity: this.trafficIntensity,
            message: `车流强度已更新为: ${(this.trafficIntensity * 100).toFixed(0)}%`
        });
    }
    
    /**
     * 根据车流强度调整模拟参数
     */
    adjustSimulationParameters() {
        // 根据强度调整车辆速度范围
        // 高强度时车辆速度较慢（交通拥堵），低强度时车辆速度较快
        const baseSpeed = 0.02;
        const speedRange = 0.03;
        
        // 强度越高，平均速度越低（0.1强度时最快，1.0强度时最慢）
        const speedMultiplier = 1.2 - this.trafficIntensity; // 范围: 1.1到0.2
        
        // 更新现有车辆的速度
        for (const vehicle of this.vehicles) {
            if (vehicle.status === 'moving') {
                // 保持车辆相对速度差异，但整体调整
                const originalSpeedRatio = (vehicle.speed - baseSpeed) / speedRange;
                vehicle.speed = baseSpeed * speedMultiplier + speedRange * originalSpeedRatio * speedMultiplier;
            }
        }
        
        // 调整车辆在边上增加的流量
        // 高强度时车辆对交通影响更大
        this.vehicleFlowImpact = 0.05 + this.trafficIntensity * 0.1; // 0.15到0.15
        
        console.log(`模拟参数已调整: 速度乘数=${speedMultiplier.toFixed(2)}, 流量影响=${this.vehicleFlowImpact.toFixed(3)}`);
    }


    /**
     * 获取随机车辆颜色
     */
    getRandomVehicleColor() {
        const colors = [
            '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7',
            '#DDA0DD', '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E9'
        ];
        return colors[Math.floor(Math.random() * colors.length)];
    }

    /**
     * 更新模拟状态
     */
    updateSimulation() {
        if (!this.isRunning) return;
        
        // 1. 更新随机交通流量
        const updatedEdges = this.graph.updateRandomTraffic();
        
        // 2. 更新车辆位置
        this.updateVehicles();
        
        // 3. 触发更新事件
        this.triggerEvent('trafficUpdate', {
            timestamp: Date.now(),
            updatedEdges: updatedEdges,
            activeVehicles: this.vehicles.filter(v => v.status === 'moving').length
        });
    }

    /**
     * 更新车辆位置
     */
    updateVehicles() {
        const vehiclesToRemove = [];
        
        for (let i = 0; i < this.vehicles.length; i++) {
            const vehicle = this.vehicles[i];
            
            if (vehicle.status === 'arrived') continue;
            
            // 获取当前边
            if (vehicle.currentEdgeIndex >= vehicle.currentPath.length - 1) {
                // 到达目的地
                vehicle.status = 'arrived';
                continue;
            }
            
            const fromVertex = vehicle.currentPath[vehicle.currentEdgeIndex];
            const toVertex = vehicle.currentPath[vehicle.currentEdgeIndex + 1];
            
            // 找到连接两个顶点的边
            const neighbors = this.graph.getNeighbors(fromVertex);
            const neighbor = neighbors.find(n => n.vertex === toVertex);
            
            if (!neighbor) {
                console.warn(`车辆 ${vehicle.id} 找不到从 ${fromVertex} 到 ${toVertex} 的边`);
                vehicle.status = 'stopped';
                continue;
            }
            
            const edge = this.graph.getEdge(neighbor.edge);
            
            // 更新车辆位置
            vehicle.position += vehicle.speed / edge.distance;
            vehicle.distanceTraveled += vehicle.speed;
            vehicle.timeElapsed += this.updateInterval / 1000; // 转换为秒
            
            if (vehicle.position >= 1) {
                // 移动到下一条边
                vehicle.currentEdgeIndex++;
                vehicle.position = 0;
                
                // 如果到达终点
                if (vehicle.currentEdgeIndex >= vehicle.currentPath.length - 1) {
                    vehicle.status = 'arrived';
                    console.log(`车辆 ${vehicle.id} 已到达目的地`);
                }
            }
            
            // 更新车辆在边上的流量（根据车流强度调整影响）
            const flowImpact = this.vehicleFlowImpact || 0.1;
            this.graph.updateEdgeFlow(edge.id, flowImpact); // 车辆增加流量
            
            this.vehicles[i] = vehicle;
        }
        
        // 移除已到达的车辆并创建新车辆
        const arrivedVehicles = this.vehicles.filter(v => v.status === 'arrived');
        if (arrivedVehicles.length > 0) {
            this.vehicles = this.vehicles.filter(v => v.status !== 'arrived');
            this.createNewVehicles(arrivedVehicles.length);
        }
        
        // 触发车辆更新事件
        this.triggerEvent('vehicleUpdate', {
            timestamp: Date.now(),
            vehicles: this.vehicles,
            arrivedCount: arrivedVehicles.length
        });
    }

    /**
     * 创建新车辆替换已到达的
     */
    createNewVehicles(count) {
        const vertices = this.graph.getAllVertices();
        
        // 根据车流强度调整创建数量
        const adjustedCount = Math.floor(count * (0.5 + this.trafficIntensity));
        
        for (let i = 0; i < adjustedCount; i++) {
            // 随机选择起点和终点
            const startVertex = Math.floor(Math.random() * vertices.length);
            let endVertex;
            do {
                endVertex = Math.floor(Math.random() * vertices.length);
            } while (endVertex === startVertex);
            
            // 计算路径（考虑交通状况）
            const pathResult = this.graph.findShortestPath(startVertex, endVertex, true);
            
            if (pathResult.path.length > 0) {
                const newVehicleId = this.vehicles.length > 0 ? 
                    Math.max(...this.vehicles.map(v => v.id)) + 1 : 0;
                
                // 根据车流强度调整车辆速度
                const baseSpeed = 0.02;
                const speedRange = 0.03;
                const speedMultiplier = 1.2 - this.trafficIntensity;
                const speed = baseSpeed * speedMultiplier + Math.random() * speedRange * speedMultiplier;
                
                const vehicle = {
                    id: newVehicleId,
                    start: startVertex,
                    end: endVertex,
                    currentPath: pathResult.path,
                    currentEdgeIndex: 0,
                    position: 0,
                    speed: speed,
                    color: this.getRandomVehicleColor(),
                    status: 'moving',
                    distanceTraveled: 0,
                    timeElapsed: 0
                };
                
                this.vehicles.push(vehicle);
            }
        }
    }


    /**
     * 获取当前交通状况统计
     */
    getTrafficStats() {
        const edges = this.graph.getAllEdges();
        let totalCapacity = 0;
        let totalFlow = 0;
        let congestedEdges = 0;
        
        for (const edge of edges) {
            totalCapacity += edge.capacity;
            totalFlow += edge.currentFlow;
            
            if (edge.currentFlow / edge.capacity > 0.7) {
                congestedEdges++;
            }
        }
        
        const utilization = totalCapacity > 0 ? (totalFlow / totalCapacity) * 100 : 0;
        const congestionRate = edges.length > 0 ? (congestedEdges / edges.length) * 100 : 0;
        
        return {
            totalEdges: edges.length,
            totalCapacity: totalCapacity,
            totalFlow: totalFlow,
            utilizationRate: utilization.toFixed(2),
            congestedEdges: congestedEdges,
            congestionRate: congestionRate.toFixed(2),
            activeVehicles: this.vehicles.filter(v => v.status === 'moving').length,
            totalVehicles: this.vehicles.length
        };
    }

    /**
     * 获取边的交通状况颜色
     */
    getEdgeTrafficColor(edge) {
        const utilization = edge.currentFlow / edge.capacity;
        
        if (utilization > 0.8) return '#FF0000'; // 红色：严重拥堵
        if (utilization > 0.6) return '#FFA500'; // 橙色：拥堵
        if (utilization > 0.4) return '#FFFF00'; // 黄色：繁忙
        if (utilization > 0.2) return '#90EE90'; // 浅绿色：畅通
        return '#008000'; // 绿色：非常畅通
    }

    /**
     * 获取所有边并添加交通颜色信息
     */
    getAllEdgesWithTraffic() {
        const edges = this.graph.getAllEdges();
        
        // 为每条边添加交通颜色
        return edges.map(edge => {
            return {
                ...edge,
                trafficColor: this.getEdgeTrafficColor(edge)
            };
        });
    }

    /**
     * 获取所有车辆
     */
    getVehicles() {
        return this.vehicles;
    }

    /**
     * 创建初始车辆
     */
    createInitialVehicles(count) {
        this.vehicles = [];
        const vertices = this.graph.getAllVertices();
        
        // 根据车流强度调整初始车辆数量
        const adjustedCount = Math.floor(count * (0.5 + this.trafficIntensity));
        
        for (let i = 0; i < adjustedCount; i++) {
            // 随机选择起点和终点
            const startVertex = Math.floor(Math.random() * vertices.length);
            let endVertex;
            do {
                endVertex = Math.floor(Math.random() * vertices.length);
            } while (endVertex === startVertex);
            
            // 计算路径
            const pathResult = this.graph.findShortestPath(startVertex, endVertex, true);
            
            if (pathResult.path.length > 0) {
                // 根据车流强度调整车辆速度
                const baseSpeed = 0.02;
                const speedRange = 0.03;
                const speedMultiplier = 1.2 - this.trafficIntensity;
                const speed = baseSpeed * speedMultiplier + Math.random() * speedRange * speedMultiplier;
                
                const vehicle = {
                    id: i,
                    start: startVertex,
                    end: endVertex,
                    currentPath: pathResult.path,
                    currentEdgeIndex: 0,
                    position: 0, // 在边上的位置（0-1）
                    speed: speed, // 移动速度（根据强度调整）
                    color: this.getRandomVehicleColor(),
                    status: 'moving', // moving, stopped, arrived
                    distanceTraveled: 0,
                    timeElapsed: 0
                };
                
                this.vehicles.push(vehicle);
            }
        }
        
        console.log(`创建了 ${this.vehicles.length} 辆初始车辆（强度: ${this.trafficIntensity}）`);
    }

    /**
     * 添加车辆到特定路径
     */
    addVehicle(startVertex, endVertex) {
        const pathResult = this.graph.findShortestPath(startVertex, endVertex, true);
        
        if (pathResult.path.length === 0) {
            console.warn(`无法找到从 ${startVertex} 到 ${endVertex} 的路径`);
            return null;
        }
        
        const newVehicleId = this.vehicles.length > 0 ? 
            Math.max(...this.vehicles.map(v => v.id)) + 1 : 0;
        
        // 根据车流强度调整车辆速度
        const baseSpeed = 0.02;
        const speedRange = 0.03;
        const speedMultiplier = 1.2 - this.trafficIntensity;
        const speed = baseSpeed * speedMultiplier + Math.random() * speedRange * speedMultiplier;
        
        const vehicle = {
            id: newVehicleId,
            start: startVertex,
            end: endVertex,
            currentPath: pathResult.path,
            currentEdgeIndex: 0,
            position: 0,
            speed: speed,
            color: this.getRandomVehicleColor(),
            status: 'moving',
            distanceTraveled: 0,
            timeElapsed: 0
        };
        
        this.vehicles.push(vehicle);
        return vehicle;
    }

    /**
     * 触发事件
     * @param {string} eventName - 事件名称
     * @param {Object} data - 事件数据
     */
    triggerEvent(eventName, data) {
        if (!this.eventListeners[eventName]) {
            this.eventListeners[eventName] = [];
        }
        
        const listeners = this.eventListeners[eventName];
        for (const listener of listeners) {
            try {
                listener(data);
            } catch (error) {
                console.error(`事件监听器错误 (${eventName}):`, error);
            }
        }
    }

    /**
     * 添加事件监听器
     * @param {string} eventName - 事件名称
     * @param {Function} callback - 回调函数
     */
    addEventListener(eventName, callback) {
        if (!this.eventListeners[eventName]) {
            this.eventListeners[eventName] = [];
        }
        this.eventListeners[eventName].push(callback);
    }

    /**
     * 移除事件监听器
     * @param {string} eventName - 事件名称
     * @param {Function} callback - 回调函数
     */
    removeEventListener(eventName, callback) {
        if (!this.eventListeners[eventName]) return;
        
        const index = this.eventListeners[eventName].indexOf(callback);
        if (index !== -1) {
            this.eventListeners[eventName].splice(index, 1);
        }
    }
}

// 导出TrafficSimulation类
if (typeof module !== 'undefined' && module.exports) {
    module.exports = TrafficSimulation;
}
