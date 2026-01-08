Page({
	data: {
		//用户全局信息
		userInfo: {},
		// 蓝牙设备连接状态
		redDeviceConnected: false,
		greenDeviceConnected: false,
		// 蓝牙适配器是否可用
		bluetoothEnabled: false,
		// 蓝牙搜索中
		searching: false
	},
	onLoad(option) {
		this.init();
		// 初始化蓝牙
		this.initBluetooth();
	},
	onShow() {},
	onUnload() {
		// 页面卸载时停止蓝牙搜索
		wx.stopBluetoothDevicesDiscovery();
		// 清理蓝牙事件监听
		wx.offBluetoothDeviceFound();
		wx.offBluetoothAdapterStateChange();
	},
	async init() {

	},

	// 初始化蓝牙适配器
	async initBluetooth() {
		try {
			// 初始化蓝牙适配器
			await wx.openBluetoothAdapter();
			this.setData({ bluetoothEnabled: true });
			console.log('蓝牙适配器初始化成功');
			
			// 监听蓝牙适配器状态变化
			wx.onBluetoothAdapterStateChange((res) => {
				this.setData({ bluetoothEnabled: res.available });
				if (!res.available) {
					// 蓝牙适配器不可用，重置状态
					this.setData({
						redDeviceConnected: false,
						greenDeviceConnected: false,
						searching: false
					});
				}
			});
			
			// 如果需要自动开始搜索，可以在这里调用
			// await this.startScan();
		} catch (err) {
			console.error('蓝牙初始化失败', err);
			this.setData({ bluetoothEnabled: false });
			wx.showToast({
				title: '蓝牙不可用，请检查权限',
				icon: 'none'
			});
		}
	},
	
	// 开始搜索蓝牙设备
	async startScan() {
		if (!this.data.bluetoothEnabled) {
			await this.initBluetooth();
			if (!this.data.bluetoothEnabled) {
				wx.showToast({ title: '蓝牙不可用', icon: 'none' });
				return;
			}
		}
		
		if (this.data.searching) {
			// 已经在搜索中
			return;
		}
		
		this.setData({ searching: true });
		
		wx.startBluetoothDevicesDiscovery({
			success: () => {
				console.log('开始搜索蓝牙设备');
				
				// 监听寻找到新设备的事件
				wx.onBluetoothDeviceFound((res) => {
					res.devices.forEach(device => {
						if (device.name === 'Fencing_Red' && !this.data.redDeviceConnected) {
							this.connectToDevice(device, 'red');
						} else if (device.name === 'Fencing_Green' && !this.data.greenDeviceConnected) {
							this.connectToDevice(device, 'green');
						}
					});
				});
			},
			fail: (err) => {
				console.error('搜索蓝牙设备失败', err);
				this.setData({ searching: false });
				wx.showToast({
					title: '搜索失败',
					icon: 'none'
				});
			}
		});
	},
	
	// 连接到指定设备
	async connectToDevice(device, type) {
		try {
			await wx.createBLEConnection({
				deviceId: device.deviceId
			});
			
			// 连接成功，更新状态
			if (type === 'red') {
				this.setData({ redDeviceConnected: true });
			} else if (type === 'green') {
				this.setData({ greenDeviceConnected: true });
			}
			
			console.log(`${device.name}连接成功`);
			
			// 如果两个设备都已连接，停止搜索
			if (this.data.redDeviceConnected && this.data.greenDeviceConnected) {
				wx.stopBluetoothDevicesDiscovery();
				this.setData({ searching: false });
			}
		} catch (err) {
			console.error(`${device.name}连接失败`, err);
		}
	},
	
	// 手动触发搜索
	searchDevices() {
		this.startScan();
	},
	
	// 搜索红色设备（新增方法）
	searchRedDevice() {
    // 如果已经在搜索中，不重复开始
    if (this.data.searching) {
      return;
    }
    
    // 设置搜索超时（10秒）
    const searchTimeout = setTimeout(() => {
      wx.stopBluetoothDevicesDiscovery();
      this.setData({ searching: false });
      wx.offBluetoothDeviceFound(listener);
      wx.showToast({
        title: '搜索超时',
        icon: 'none'
      });
    }, 10000);
    
    // 临时监听器，仅处理Fencing_Red设备
    const listener = (res) => {
      res.devices.forEach(device => {
        if (device.name === 'Fencing_Red' && !this.data.redDeviceConnected) {
          // 弹出确认窗口询问用户是否连接
          wx.showModal({
            title: '设备发现',
            content: '找到设备 Fencing_Red，是否连接？',
            success: (res) => {
              if (res.confirm) {
                // 用户确认连接
                this.connectToDevice(device, 'red');
                // 找到设备并确认连接后，停止搜索
                clearTimeout(searchTimeout);
                wx.stopBluetoothDevicesDiscovery();
                this.setData({ searching: false });
                wx.offBluetoothDeviceFound(listener);
              } else if (res.cancel) {
                // 用户取消连接，继续搜索
                console.log('用户取消连接，继续搜索');
                wx.showToast({
                  title: '已取消连接',
                  icon: 'none'
                });
              }
            }
          });
        }
      });
    };
    
    // 添加临时监听器
    wx.onBluetoothDeviceFound(listener);
    
    // 开始搜索
    wx.startBluetoothDevicesDiscovery({
      success: () => {
        console.log('开始搜索Fencing_Red设备');
        this.setData({ searching: true });
      },
      fail: (err) => {
        clearTimeout(searchTimeout);
        console.error('搜索Fencing_Red设备失败', err);
        this.setData({ searching: false });
        wx.offBluetoothDeviceFound(listener);
        wx.showToast({
          title: '搜索失败',
          icon: 'none'
        });
      }
    });
  },

  // 断开蓝牙连接
	async disconnectDevice(type) {
		// 实际应用中需要记录已连接的deviceId
		// 这里简化处理，只更新UI状态
		if (type === 'red') {
			this.setData({ redDeviceConnected: false });
		} else if (type === 'green') {
			this.setData({ greenDeviceConnected: false });
		}
		
		// 如果没有任何设备连接，可以考虑停止搜索
		if (!this.data.redDeviceConnected && !this.data.greenDeviceConnected) {
			wx.stopBluetoothDevicesDiscovery();
			this.setData({ searching: false });
		}
	},
	
	// setUser 自定义方法
	async setUserFunction(param) {
		this.$session.setUser({
			token: '1111',
			username: 'DIY',
			nickname: 'DIYGW可视化',
			//用户角色
			roles: ['role1', 'role2'],
			//用户权限，这里的权限值可以很多个
			permissions: ['user/edit', 'user/del']
		});
		this.userInfo = this.$session.getUser();
	},
	// clearUser 自定义方法
	async clearUserFunction(param) {
		//清空用户值
		this.$session.clearUser();
		this.userInfo = this.$session.getUser() || {};
	},
	// setValue 自定义方法
	async setValueFunction(param) {
		this.$session.setUserValue('key', 'value');
	}
});
