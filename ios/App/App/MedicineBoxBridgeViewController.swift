import Capacitor

class MedicineBoxBridgeViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        super.capacitorDidLoad()
        bridge?.registerPluginInstance(MedicineBoxRecognizerPlugin())
    }
}
